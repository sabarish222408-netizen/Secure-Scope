// Handl
import type { Request, Response } from "express";
import { supabase } from "../config/supabase";

const COOKIE_NAME = "ss_access_token";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

function setAuthCookie(
  res: Response,
  accessToken: string,
  expiresIn: number
) {
  res.cookie(COOKIE_NAME, accessToken, {
    ...cookieOptions,
    maxAge: expiresIn * 1000,
  });
}

// REGISTER
export async function register(req: Request, res: Response) {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: "Enter a name, valid email and password of at least 8 characters.",
      });
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { full_name: name.trim() },
      },
    });

    if (error) {
      return res.status(400).json({ message: error.message });
    }

    if (data.session) {
      setAuthCookie(
        res,
        data.session.access_token,
        data.session.expires_in
      );
    }

    return res.status(201).json({
      session: data.session
        ? { user: { id: data.user!.id, email: data.user!.email } }
        : null,
      message: data.session
        ? "Registration successful."
        : "Check your email to confirm your account.",
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      message: "Registration could not be completed.",
    });
  }
}

// LOGIN
export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

    if (error || !data.session || !data.user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    setAuthCookie(
      res,
      data.session.access_token,
      data.session.expires_in
    );

   return res.json({
  session: {
    user: {
      id: data.user.id,
      email: data.user.email,
    },
  },
});
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      message: "Login could not be completed.",
    });
  }
}

// GET CURRENT SESSION
export async function getSession(req: Request, res: Response) {
  try {
    const token = req.cookies?.[COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        message: "No active session.",
      });
    }

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      res.clearCookie(COOKIE_NAME, cookieOptions);

      return res.status(401).json({
        message: "Session expired. Please log in again.",
      });
    }

    return res.json({
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });
  } catch (error) {
    console.error("Session error:", error);
    return res.status(500).json({
      message: "Could not check the current session.",
    });
  }
}

// PASSWORD RESET
export async function forgotPassword(req: Request, res: Response) {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "A valid email is required.",
      });
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase()
    );

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.json({
      message: "If the account exists, password reset instructions will be sent.",
    });
  } catch (error) {
    console.error("Password reset error:", error);
    return res.status(500).json({
      message: "Password reset could not be requested.",
    });
  }
}

// LOGOUT
export async function logout(_req: Request, res: Response) {
  res.clearCookie(COOKIE_NAME, cookieOptions);

  return res.json({
    message: "Logged out successfully.",
  });
}
