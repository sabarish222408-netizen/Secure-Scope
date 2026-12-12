import { isIP } from "node:net";
import { z } from "zod";

const PREDICTION_TIMEOUT_MS = 5000;
const DEFAULT_ML_SERVICE_URL = "http://127.0.0.1:8000";

const predictionSchema = z.object({
  risk_status: z.enum(["low_risk", "suspicious", "high_risk"]),
  risk_score: z.number().int().min(0).max(100),
  prediction: z.enum(["phishing", "legitimate"]),
  confidence: z.number().min(0).max(1),
  explanation: z.array(z.string()),
});

export type ModelPrediction = z.infer<typeof predictionSchema>;
export type UrlRiskStatus = "Low Risk" | "Suspicious" | "High Risk";

export interface UrlAnalysis {
  riskStatus: UrlRiskStatus;
  riskScore: number;
  prediction: ModelPrediction["prediction"];
  confidence: number;
  httpsEnabled: boolean;
  domainInfo: {
    hostname: string;
    port: string | null;
  };
  suspiciousIndicators: [];
  explanation: string;
  recommendations: string[];
  analysisType: "machine_learning";
}

export type HeuristicRiskStatus = "Safe" | "Suspicious" | "High Risk";

export interface SuspiciousIndicator {
  code: string;
  label: string;
  detail: string;
  points: number;
}

export interface HeuristicUrlAnalysis {
  riskStatus: HeuristicRiskStatus;
  riskScore: number;
  httpsEnabled: boolean;
  domainInfo: {
    hostname: string;
    port: string | null;
  };
  suspiciousIndicators: SuspiciousIndicator[];
  explanation: string;
  recommendations: string[];
  analysisType: "preliminary_heuristic";
}

export class UrlAnalysisServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: 400 | 500 | 502 | 503 | 504,
  ) {
    super(message);
    this.name = "UrlAnalysisServiceError";
  }
}

function getPredictionEndpoint(): string {
  const configuredUrl = process.env.ML_SERVICE_URL || DEFAULT_ML_SERVICE_URL;
  let baseUrl: URL;

  try {
    baseUrl = new URL(configuredUrl);
  } catch {
    throw new UrlAnalysisServiceError(
      "The URL prediction service is misconfigured.",
      500,
    );
  }

  if (
    !["http:", "https:"].includes(baseUrl.protocol) ||
    baseUrl.username ||
    baseUrl.password
  ) {
    throw new UrlAnalysisServiceError(
      "The URL prediction service is misconfigured.",
      500,
    );
  }

  baseUrl.pathname = `${baseUrl.pathname.replace(/\/+$/, "")}/predict`;
  baseUrl.search = "";
  baseUrl.hash = "";
  return baseUrl.toString();
}

async function requestPrediction(url: string): Promise<ModelPrediction> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    PREDICTION_TIMEOUT_MS,
  );

  try {
    const response = await fetch(getPredictionEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
      signal: controller.signal,
    });

    if (response.status === 503) {
      throw new UrlAnalysisServiceError(
        "The URL prediction model is unavailable. Train the model with validated data and try again.",
        503,
      );
    }
    if (response.status === 422) {
      throw new UrlAnalysisServiceError(
        "The URL prediction service rejected the URL.",
        400,
      );
    }
    if (!response.ok) {
      throw new UrlAnalysisServiceError(
        "The URL prediction service returned an error.",
        502,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      if (controller.signal.aborted) {
        throw new UrlAnalysisServiceError(
          "The URL prediction service timed out. Try again.",
          504,
        );
      }
      throw new UrlAnalysisServiceError(
        "The URL prediction service returned an invalid response.",
        502,
      );
    }

    const parsed = predictionSchema.safeParse(payload);
    if (!parsed.success) {
      throw new UrlAnalysisServiceError(
        "The URL prediction service returned an unexpected response.",
        502,
      );
    }

    return parsed.data;
  } catch (error) {
    if (error instanceof UrlAnalysisServiceError) {
      throw error;
    }
    if (controller.signal.aborted) {
      throw new UrlAnalysisServiceError(
        "The URL prediction service timed out. Try again.",
        504,
      );
    }
    throw new UrlAnalysisServiceError(
      "The URL prediction service is unavailable. Try again later.",
      503,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzeUrlWithModel(url: string): Promise<UrlAnalysis> {
  const prediction = await requestPrediction(url);
  const parsedUrl = new URL(url);
  const riskStatus: UrlRiskStatus =
    prediction.risk_status === "high_risk"
      ? "High Risk"
      : prediction.risk_status === "suspicious"
        ? "Suspicious"
        : "Low Risk";
  const recommendations = [
    "This machine-learning result is an estimate based on URL text and cannot guarantee website safety.",
    "Verify the exact hostname through a trusted channel before entering credentials or payment details.",
  ];

  if (prediction.risk_status !== "low_risk") {
    recommendations.push(
      "Avoid signing in or making payments until you independently verify the destination.",
    );
  }

  return {
    riskStatus,
    riskScore: prediction.risk_score,
    prediction: prediction.prediction,
    confidence: prediction.confidence,
    httpsEnabled: parsedUrl.protocol === "https:",
    domainInfo: {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || null,
    },
    suspiciousIndicators: [],
    explanation: prediction.explanation.join(" "),
    recommendations,
    analysisType: "machine_learning",
  };
}

export function analyzeUrl(url: URL): HeuristicUrlAnalysis {
  const suspiciousIndicators: SuspiciousIndicator[] = [];
  const addIndicator = (
    code: string,
    label: string,
    detail: string,
    points: number,
  ) => {
    suspiciousIndicators.push({ code, label, detail, points });
  };

  const httpsEnabled = url.protocol === "https:";
  const hostname = url.hostname.toLowerCase();
  const unwrappedHostname = hostname.replace(/^\[|\]$/g, "");

  if (!httpsEnabled) {
    addIndicator(
      "no-https",
      "Unencrypted connection",
      "The URL uses HTTP rather than HTTPS, so traffic is not protected by TLS.",
      20,
    );
  }

  if (url.username || url.password) {
    addIndicator(
      "embedded-credentials",
      "Credentials embedded in URL",
      "The URL contains user information before the hostname, a pattern that can obscure the actual destination.",
      30,
    );
  }

  if (isIP(unwrappedHostname)) {
    addIndicator(
      "ip-host",
      "IP address used as host",
      "The destination is written as an IP address instead of a domain name.",
      20,
    );
  }

  if (hostname.split(".").some((label) => label.startsWith("xn--"))) {
    addIndicator(
      "punycode-host",
      "Internationalized hostname",
      "The hostname contains a punycode label; inspect it carefully for look-alike characters.",
      25,
    );
  }

  if (
    /(?:login|verify|secure|account|update|wallet|payment|support|signin|password)/i.test(
      hostname,
    )
  ) {
    addIndicator(
      "sensitive-host-words",
      "Sensitive term in hostname",
      "The hostname contains a term sometimes used to imitate sign-in or account services; this alone does not establish malicious intent.",
      15,
    );
  }

  if (hostname.split(".").length > 4) {
    addIndicator(
      "deep-subdomains",
      "Many hostname labels",
      "The hostname has multiple subdomains, which can make the registered destination harder to recognize.",
      10,
    );
  }

  if (hostname.length > 50) {
    addIndicator(
      "long-hostname",
      "Unusually long hostname",
      "Long hostnames can make the actual destination difficult to inspect.",
      10,
    );
  }

  if (url.port && url.port !== "80" && url.port !== "443") {
    addIndicator(
      "nonstandard-port",
      "Non-standard port",
      `The URL uses port ${url.port} instead of the usual web ports.`,
      10,
    );
  }

  if (url.href.length > 200) {
    addIndicator(
      "long-url",
      "Long URL",
      "The URL is unusually long, so review its full destination and parameters before using it.",
      5,
    );
  }

  const riskScore = Math.min(
    100,
    suspiciousIndicators.reduce((score, indicator) => score + indicator.points, 0),
  );
  const riskStatus: HeuristicRiskStatus =
    riskScore >= 60 ? "High Risk" : riskScore >= 25 ? "Suspicious" : "Safe";
  const recommendations = [
    "This is a preliminary heuristic assessment, not proof that a site is safe or malicious.",
    "Check the exact hostname against a trusted source before entering credentials or payment details.",
  ];

  if (!httpsEnabled) {
    recommendations.push(
      "Avoid sending sensitive information over this unencrypted HTTP connection.",
    );
  }

  if (suspiciousIndicators.length > 0) {
    recommendations.push(
      "Open links only when you expected them and can independently verify the sender and destination.",
    );
  }

  return {
    riskStatus,
    riskScore,
    httpsEnabled,
    domainInfo: {
      hostname,
      port: url.port || null,
    },
    suspiciousIndicators,
    explanation:
      "This preliminary assessment uses URL structure only. No threat-intelligence or reputation lookup was performed, and SecureScope did not visit the submitted website.",
    recommendations,
    analysisType: "preliminary_heuristic",
  };
}
