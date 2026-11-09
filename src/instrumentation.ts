import type { Instrumentation } from "next";
import { describeRequestError } from "@/lib/error-log";

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  console.error(describeRequestError(error, request, context));
};
