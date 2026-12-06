"use client";

import { demoBackend } from "./demo";
import { supabaseBackend } from "./supabase";
import type { Backend } from "./types";

export const isLive = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const backend: Backend = isLive ? supabaseBackend : demoBackend;

export type { Backend, StaffSession } from "./types";
