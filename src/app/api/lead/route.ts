import { NextResponse } from "next/server";
import { serverClient } from "@/sanity/lib/serverClient";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { email, phone, message } = (body ?? {}) as {
    email?: unknown;
    phone?: unknown;
    message?: unknown;
  };

  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
  }

  const trimmedPhone = typeof phone === "string" ? phone.trim() : "";
  const trimmedMessage = typeof message === "string" ? message.trim() : "";

  try {
    await serverClient.create({
      // The trailing dot makes Sanity generate "lead.<random>". IDs containing a
      // dot need a token to read, so submissions stay out of the public dataset.
      _id: "lead.",
      _type: "lead",
      email: email.trim(),
      ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      ...(trimmedMessage ? { message: trimmedMessage } : {}),
    });
  } catch (err) {
    console.error("Failed to create lead:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
