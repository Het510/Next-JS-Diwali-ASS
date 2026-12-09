import connectDB from "../config/mongodb";
import User from "../models/User";
import {
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { loginSchema } from "../validations/schemas";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifySessionToken,
  deriveNameFromEmail,
} from "../lib/auth";

function isHttpsRequest(request) {
  const proto = request?.headers?.get?.("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return Boolean(request?.url?.startsWith("https://"));
}

function buildSessionCookie(token, maxAge = SESSION_MAX_AGE_SECONDS, secure = false) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export async function login(request) {
  try {
    await connectDB();
    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = loginSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const { email, name } = validation.data;
    const displayName = name?.trim() || deriveNameFromEmail(email);

    const user = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          email,
          name: displayName,
          lastLoginAt: new Date(),
        },
        $setOnInsert: {
          role: "Freelance Pro",
        },
      },
      { upsert: true, new: true, runValidators: true }
    ).lean();

    const token = await createSessionToken(user);
    const response = Response.json(
      {
        success: true,
        data: {
          user: {
            id: String(user._id),
            email: user.email,
            name: user.name,
            role: user.role,
            lastLoginAt: user.lastLoginAt,
          },
        },
      },
      { status: 200 }
    );

    response.headers.set(
      "Set-Cookie",
      buildSessionCookie(token, SESSION_MAX_AGE_SECONDS, isHttpsRequest(request))
    );
    return response;
  } catch (error) {
    return handleApiError(error, "POST /api/auth/login");
  }
}

export async function logout(request) {
  const response = Response.json(
    {
      success: true,
      data: { message: "Logged out successfully" },
    },
    { status: 200 }
  );
  response.headers.set(
    "Set-Cookie",
    buildSessionCookie("", 0, isHttpsRequest(request))
  );
  return response;
}

export async function me(request) {
  try {
    const token = request.cookies?.get?.(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);
    if (!session) {
      return jsonError("Not authenticated", 401);
    }

    return jsonSuccess({
      user: {
        id: session.id,
        email: session.email,
        name: session.name,
        role: session.role || "Freelance Pro",
      },
    });
  } catch (error) {
    return handleApiError(error, "GET /api/auth/me");
  }
}
