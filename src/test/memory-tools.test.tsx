import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  translate: vi.fn(),
  profile: { preferred_language: "fr" },
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: { profile: mocks.profile } }) }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => mocks.translate }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "reader" } }) }));
vi.mock("@/lib/archive", () => ({ profileQuery: () => ({}) }));
vi.mock("@/lib/translate.functions", () => ({ translateMemory: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));

import { TranslateButton } from "@/components/lifeecho/memory-tools";

afterEach(cleanup);
beforeEach(() => {
  mocks.translate.mockReset();
  mocks.profile.preferred_language = "fr";
});

describe("memory translation controls", () => {
  it("requests the reader's chosen language and the memorial source", async () => {
    const translated = { title: "Un souvenir", body: "Une journée heureuse.", language: "fr", cached: false };
    mocks.translate.mockResolvedValue(translated);
    const onChange = vi.fn();
    render(<TranslateButton memoryId="memorial-id" source="archive" translation={null} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ title: translated.title, body: translated.body, language: "fr" }));
    expect(mocks.translate).toHaveBeenCalledWith({ data: { memoryId: "memorial-id", language: "fr", source: "archive" } });
  });
  it("restores the original without generating another translation", () => {
    const onChange = vi.fn();
    render(<TranslateButton memoryId="memory-id" translation={{ title: "Souvenir", body: null, language: "fr" }} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onChange).toHaveBeenCalledWith(null);
    expect(mocks.translate).not.toHaveBeenCalled();
  });
  it("clears a translation that no longer matches the reader's chosen language", async () => {
    const onChange = vi.fn();
    render(<TranslateButton memoryId="memory-id" translation={{ title: "Memory", body: null, language: "en" }} onChange={onChange} />);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(null));
    expect(mocks.translate).not.toHaveBeenCalled();
  });
});