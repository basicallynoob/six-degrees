import { NextResponse } from "next/server";
import { StorageNotConfiguredError } from "./redis";

export function jsonError(status: number, error: string, extra?: object) {
  return NextResponse.json(
    { error, ...extra },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function handleRouteError(error: unknown) {
  if (error instanceof StorageNotConfiguredError) {
    return jsonError(503, "Storage is not configured yet.");
  }
  console.error(error);
  return jsonError(500, "Something went wrong. Please try again.");
}
