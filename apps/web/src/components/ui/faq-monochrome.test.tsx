import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FaqAccordionMonochrome } from "./faq-monochrome";

const items = [
  { question: "What is this environment?", answer: "Development only, with no live deployment claim.", meta: "Status" },
  { question: "Where are the documents?", answer: "The technical documentation lives in the public repository." },
];

describe("FaqAccordionMonochrome", () => {
  it("keeps collapsed answers outside the question's accessible name and hidden", () => {
    render(<FaqAccordionMonochrome items={items} />);
    const trigger = screen.getByRole("button", { name: items[0].question });
    const panel = document.getElementById(trigger.getAttribute("aria-controls")!);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAccessibleDescription(items[0].meta);
    expect(trigger.parentElement).toHaveRole("heading");
    expect(trigger.parentElement?.children).toHaveLength(1);
    expect(trigger).not.toContainElement(panel);
    expect(panel).toHaveAttribute("hidden");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.getByText(items[0].answer)).not.toBeVisible();
  });

  it("opens and closes by keyboard, keeps focus, and shows only one answer at once", async () => {
    const user = userEvent.setup();
    render(<FaqAccordionMonochrome items={items} />);
    const first = screen.getByRole("button", { name: items[0].question });
    const second = screen.getByRole("button", { name: items[1].question });
    await user.tab();
    expect(first).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(first).toHaveAccessibleName(items[0].question);
    expect(screen.getByRole("region", { name: items[0].question })).toHaveTextContent(items[0].answer);
    expect(first).toHaveFocus();
    await user.tab();
    expect(second).toHaveFocus();
    await user.keyboard(" ");
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(items[0].answer)).not.toBeVisible();
    expect(screen.getByRole("region", { name: items[1].question })).toHaveTextContent(items[1].answer);
    expect(second).toHaveFocus();
    await user.keyboard(" ");
    expect(second).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("uses independent, unique control IDs across component instances", () => {
    const { container } = render(<><FaqAccordionMonochrome items={items} /><FaqAccordionMonochrome items={items} /></>);
    const lists = screen.getAllByRole("list");
    const first = within(lists[0]).getByRole("button", { name: items[0].question });
    const duplicate = within(lists[1]).getByRole("button", { name: items[0].question });
    expect(first.id).not.toBe(duplicate.id);
    expect(first.getAttribute("aria-controls")).not.toBe(duplicate.getAttribute("aria-controls"));
    const ids = Array.from(container.querySelectorAll("[id]"), (el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(duplicate).toHaveAttribute("aria-expanded", "false");
    expect(screen.getAllByRole("region")).toHaveLength(1);
  });

  it("renders long content as an unconstrained readable panel", () => {
    const longAnswer = "Substantial information for reviewing test evidence. ".repeat(80);
    render(<FaqAccordionMonochrome items={[{ question: "Long answer", answer: longAnswer }]} />);
    fireEvent.click(screen.getByRole("button", { name: "Long answer" }));
    const panel = screen.getByRole("region", { name: "Long answer" });
    expect(panel).not.toHaveAttribute("hidden");
    expect(panel.className).not.toMatch(/max-h-|overflow-hidden/);
    expect(panel).toHaveTextContent(longAnswer.trim());
  });
});
