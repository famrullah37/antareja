"use client";

import dynamic from "next/dynamic";

// ssr: false hanya boleh dipakai di Client Component (Next 15+), jadi dibungkus di sini.
export default dynamic(() => import("./Countdown"), { ssr: false });
