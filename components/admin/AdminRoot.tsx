"use client";

import dynamic from "next/dynamic";
import { SANDBOX_AVAILABLE } from "@/store/admin-store";

// Loaded only when needed, so the panel stays out of the other environments
const AdminPanel = SANDBOX_AVAILABLE ? dynamic(() => import("./AdminPanel"), { ssr: false }) : null;

const AdminRoot = () => (AdminPanel ? <AdminPanel /> : null);

export default AdminRoot;
