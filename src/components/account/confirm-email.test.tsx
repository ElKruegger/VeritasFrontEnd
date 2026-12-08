import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConfirmEmailNotice } from "./confirm-email-notice";
import { ConfirmEmailView } from "./confirm-email-view";

const api = vi.hoisted(() => ({ POST: vi.fn(), GET: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApi: api }));

const search = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => search.params,
}));

function renderWithQueries(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

const confirmedUser = {
  id: "7b6c0f3e-0000-0000-0000-000000000001",
  email: "erick@example.com",
  firstName: "Erick",
  lastName: "Krug",
  role: "Customer",
  emailConfirmed: true,
};

afterEach(cleanup);

beforeEach(() => {
  api.POST.mockReset();
  api.GET.mockReset();
  localStorage.clear(); // no session hint: the visitor counts as signed out
});

describe("ConfirmEmailView", () => {
  it("confirms the token from the link once and takes it out of the address bar", async () => {
    search.params = new URLSearchParams("token=abc_DEF-123");
    window.history.replaceState(
      null,
      "",
      "/account/confirm-email?token=abc_DEF-123",
    );
    api.POST.mockResolvedValue({
      data: confirmedUser,
      response: new Response(null, { status: 200 }),
    });

    renderWithQueries(<ConfirmEmailView />);

    expect(
      await screen.findByRole("heading", { name: "Your email is confirmed." }),
    ).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledTimes(1);
    expect(api.POST).toHaveBeenCalledWith("/api/v1/auth/confirm-email", {
      body: { token: "abc_DEF-123" },
    });
    expect(window.location.search).toBe("");
    // Not signed in on this device: offer to sign in.
    expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
  });

  it("explains an invalid or expired link with the API's message", async () => {
    search.params = new URLSearchParams("token=expired");
    api.POST.mockResolvedValue({
      error: { detail: "This confirmation link is invalid or has expired." },
      response: new Response(null, { status: 400 }),
    });

    renderWithQueries(<ConfirmEmailView />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This confirmation link is invalid or has expired.",
    );
  });

  it("doesn't call the API for a link without a token", () => {
    search.params = new URLSearchParams();

    renderWithQueries(<ConfirmEmailView />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The link is incomplete",
    );
    expect(api.POST).not.toHaveBeenCalled();
  });
});

describe("ConfirmEmailNotice", () => {
  it("sends a new link when asked", async () => {
    api.POST.mockResolvedValue({
      response: new Response(null, { status: 204 }),
    });
    renderWithQueries(
      <ConfirmEmailNotice email="erick@example.com" reason="checkout" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Send a new link" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "A new link is on its way",
    );
    expect(api.POST).toHaveBeenCalledWith("/api/v1/auth/resend-confirmation");
  });

  it("says when to try again after too many requests", async () => {
    api.POST.mockResolvedValue({
      response: new Response(null, { status: 429 }),
    });
    renderWithQueries(
      <ConfirmEmailNotice email="erick@example.com" reason="account" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Send a new link" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Too many attempts"),
    );
  });
});
