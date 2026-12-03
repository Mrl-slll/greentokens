import type { ArtifactSummary } from "./types";

/** Use local metadata only; never accept a server-supplied path as a filename. */
export function artifactFilename(artifact: ArtifactSummary): string {
  const id = artifact.artifact_id.replace(/[^a-z0-9-]/gi, "").slice(0, 64) || "unknown";
  const extension = artifact.kind === "model" ? "bin" : artifact.kind === "log" ? "txt" : "json";
  return `greentokens-${artifact.kind}-${id}.${extension}`;
}

export function saveArtifact(blob: Blob, artifact: ArtifactSummary): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = artifactFilename(artifact);
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
