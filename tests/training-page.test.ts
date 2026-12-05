// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/types";
import { saveArtifact } from "@/lib/download";
vi.mock("@/lib/download", () => ({ saveArtifact: vi.fn() }));
import JobPage from "@/app/jobs/[id]/page";

const client = vi.hoisted(() => ({ getJob: vi.fn(), getResult: vi.fn(), getArtifactText: vi.fn(), getArtifact: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "training-job" }) }));
vi.mock("@/components/AppProvider", () => ({ useApp: () => ({ client, user: "alice", mode: "live" }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("renders an actual model result, offers download, and retrieves approved logs", async () => {
  client.getJob.mockResolvedValue({ job_id: "training-job", template_id: "linear_regression_v1", status: "SUCCEEDED", input_source: "inline", created_at: "2026-11-14T12:00:00Z", attempt_count: 1,
    artifacts: [{ artifact_id: "log-1", kind: "log", size_bytes: 20, sha256: "abc", expires_at: "2026-11-15T12:00:00Z" }] });
  client.getResult.mockResolvedValue({ result: { model_type: "linear_regression", slope: 2, intercept: 1, training_mse: 0, samples: 5 }, job_id: "training-job", attempt_id: "attempt" });
  client.getArtifactText.mockResolvedValue({ text: "Approved pipeline completed", contentType: "text/plain" });
  render(createElement(JobPage));
  expect(await screen.findByText(/Trained model: y = 2/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "Download result JSON" }).getAttribute("download")).toBe("greentokens-training-job.json");
  fireEvent.click(screen.getByRole("button", { name: "View log" }));
  expect(await screen.findByText("Approved pipeline completed")).toBeTruthy();
  expect(client.getArtifactText).toHaveBeenCalledWith("alice", "log-1");
});

it("downloads a provider checkpoint as a blob and renders provider result metadata", async () => {
  const artifact = { artifact_id: "model-1", kind: "model", size_bytes: 6, sha256: "abc", expires_at: "2026-11-15T12:00:00Z" };
  client.getJob.mockResolvedValue({ job_id: "training-job", template_id: "text_finetune_v1", status: "SUCCEEDED", created_at: "2026-11-14T12:00:00Z", attempt_count: 1, artifacts: [artifact] });
  client.getResult.mockResolvedValue({ accuracy: 0.9, model: "bert-mini" });
  const blob = new Blob([new Uint8Array([0, 255, 128, 10, 13, 1])]);
  client.getArtifact.mockResolvedValue(blob);
  render(createElement(JobPage));
  fireEvent.click(await screen.findByRole("button", { name: "Download model" }));
  await vi.waitFor(() => expect(saveArtifact).toHaveBeenCalledWith(blob, artifact));
  expect(client.getArtifact).toHaveBeenCalledWith("alice", "model-1", expect.any(AbortSignal));
  expect(screen.queryByRole("button", { name: "View model" })).toBeNull();
  expect(screen.getByText(/"accuracy": 0.9/)).toBeTruthy();
});

it("shows artifact expiry without saving an error response as a file", async () => {
  client.getJob.mockResolvedValue({ job_id: "training-job", status: "SUCCEEDED", created_at: "2026-11-14T12:00:00Z", attempt_count: 1, artifacts: [{ artifact_id: "model-1", kind: "model", size_bytes: 6, expires_at: "2026-11-15T12:00:00Z" }] });
  client.getResult.mockResolvedValue({ accuracy: 0.9 });
  client.getArtifact.mockRejectedValue(new ApiError(410, "Expired"));
  render(createElement(JobPage));
  fireEvent.click(await screen.findByRole("button", { name: "Download model" }));
  expect(await screen.findByText(/This artifact has expired/)).toBeTruthy();
  expect(saveArtifact).not.toHaveBeenCalled();
});
