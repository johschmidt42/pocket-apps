import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CloudFileCard } from "./cloud-file-card.tsx";
import type { DocumentLink } from "./schema.ts";

const SAVED: DocumentLink = {
  id: "d1",
  title: "Vertrag",
  link: "https://onedrive.live.com?cid=A&id=A!s1",
  note: "",
  cloudFile: null,
};

describe("CloudFileCard", () => {
  it("shows only the name for a file without a known place: the logo tells OneDrive", () => {
    render(
      <CloudFileCard
        service="onedrive"
        title="Vertrag"
        saved={null}
        picked={null}
        onRemove={vi.fn()}
      />,
    );

    expect(screen.getByRole("group", { name: "Datei in OneDrive: Vertrag" })).toHaveTextContent(
      /^VertragDatei abwählen$/,
    );
    expect(screen.queryByRole("button", { name: "In OneDrive prüfen" })).toBeNull();
  });

  it("tells a saved file that was not checked, and one that is gone without a known place", () => {
    const { rerender } = render(
      <CloudFileCard
        service="onedrive"
        title="Vertrag"
        saved={SAVED}
        picked={null}
        onRemove={vi.fn()}
      />,
    );
    expect(screen.getByText("Die App hat die Datei noch nicht geprüft.")).toBeInTheDocument();

    const gone = {
      service: "onedrive" as const,
      fileId: "A!s1",
      folder: "",
      fileName: "",
      found: false,
      checkedAt: "2026-12-10T10:00:00.000Z",
    };
    rerender(
      <CloudFileCard
        service="onedrive"
        title="Vertrag"
        saved={{ ...SAVED, cloudFile: gone }}
        picked={null}
        onRemove={vi.fn()}
      />,
    );
    expect(screen.getByText(/^Nicht gefunden \(geprüft am \d\d\.12\.2026\)$/)).toBeInTheDocument();
  });
});
