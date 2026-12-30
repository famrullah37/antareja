"use client";

import { tahanResetOtomatis } from "@/lib/kosongkanForm";
import { useEffect } from "react";

export default function JagaIsianForm() {
  useEffect(() => {
    document.addEventListener("reset", tahanResetOtomatis, true);
    return () => document.removeEventListener("reset", tahanResetOtomatis, true);
  }, []);
  return null;
}
