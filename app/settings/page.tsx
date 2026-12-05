"use client";
import { useApp } from "@/components/AppProvider";
export default function Settings() {
  const { user } = useApp();
  return <div className="space-y-4"><h1 className="text-2xl font-semibold">Settings</h1>
    <p>Connected to the live GreenTokens API. Start the local backend to submit jobs and retrieve results.</p>
    <p className="text-sm text-neutral-600">Development identity: <strong>{user}</strong> (change it in the top bar). These are nonsecret selectors, not accounts. There is no profile or billing API.</p></div>;
}
