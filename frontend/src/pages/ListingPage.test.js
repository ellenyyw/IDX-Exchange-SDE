import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import ListingsPage from "./ListingsPage";
import { getProperty } from "../api/client";

jest.mock("../api/client", () => ({
    getProperty: jest.fn(),
}));

jest.mock("../components/PropertyCard", () => {
    return function MockPropertyCard({ property }) {
        return <div>Property {property.id}</div>;
    };
});

beforeEach(() => {
    jest.clearAllMocks();

    window.scrollTo = jest.fn();

    getProperty.mockImplementation(async ({ limit, offset }) => ({
        total: 50,
        results: Array.from(
            { length: Math.max(0, Math.min(limit, 50 - offset)) },
            (_, index) => ({ id: offset + index + 1 })
        ),
    }));
});

test("disables Previous on the first page and Next on the last page", async () => {
    render(<ListingsPage />);
    await screen.findByText("Property 1");

    const previous = () => screen.getByRole("button", { name: /go to previous page/i });
    const next = () => screen.getByRole("button", { name: /go to next page/i });
    expect(previous()).toBeDisabled();
    expect(next()).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: /^go to page 3$/i }));
    await screen.findByText("Property 41");

    expect(previous()).toBeEnabled();
    expect(next()).toBeDisabled();
});

test("shows ellipses and boundary pages for many results", async () => {
    getProperty.mockImplementation(async ({ offset }) => ({
        total: 200,
        results: [{ id: offset + 1 }],
    }));

    render(<ListingsPage />);
    fireEvent.click(await screen.findByRole("button", { name: /^go to page 3$/i }));
    await screen.findByText("Property 41");
    fireEvent.click(screen.getByRole("button", { name: /^go to page 5$/i }));
    await screen.findByText("Property 81");

    expect(screen.getAllByText("…")).toHaveLength(2);
    expect(screen.getByRole("button", { name: /^go to page 1$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^go to page 10$/i })).toBeInTheDocument();
});

test('Pagination with correct limit and offsets', async () => {
    render(<ListingsPage />);

    expect(await screen.findByText("Property 1")).toBeInTheDocument();

    expect(getProperty).toHaveBeenLastCalledWith({
        limit: 20,
        offset: 0,
    });

    fireEvent.click(
        screen.getByRole("button", { name: /go to page 2/i })
    );

    expect(await screen.findByText("Property 21")).toBeInTheDocument();

    expect(getProperty).toHaveBeenLastCalledWith({
        limit: 20,
        offset: 20,
    });

    expect(screen.queryByText("Property 1")).not.toBeInTheDocument();

    fireEvent.click(
        screen.getByRole("button", { name: /go to page 3/i })
    );

    expect(await screen.findByText("Property 41")).toBeInTheDocument();

    expect(getProperty).toHaveBeenLastCalledWith({
        limit: 20,
        offset: 40,
    });

    expect(await screen.findByText("Property 50")).toBeInTheDocument();

    expect(screen.queryByText("Property 51")).not.toBeInTheDocument();
})

test("Navigates to next page with active filters preserved and scrolls to top", async () => {
    render(<ListingsPage />);

    await screen.findByText("Property 1");

    fireEvent.change(screen.getByRole("textbox", { name: /city/i }), {
        target: { value: "Irvine" },
    });

    fireEvent.click(
        screen.getByRole("button", { name: /^search$/i })
    );

    await waitFor(() => {
        expect(getProperty).toHaveBeenLastCalledWith({
            city: "Irvine",
            limit: 20,
            offset: 0,
        });
    });

    const nextButton = await screen.findByRole("button", {
        name: /go to next page/i,
    });

    window.scrollTo.mockClear();
    fireEvent.click(nextButton);

    expect(await screen.findByText("Property 21")).toBeInTheDocument();

    expect(getProperty).toHaveBeenLastCalledWith({
        city: "Irvine",
        limit: 20,
        offset: 20,
    });

    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
});

test('Applying new filters resets to page 1', async () => {
    render(<ListingsPage />);

    fireEvent.click(
        await screen.findByRole("button", {
            name: /go to page 2/i,
        })
    );

    await screen.findByText("Property 21");

    fireEvent.change(screen.getByRole("textbox", { name: /city/i }), {
        target: { value: "Irvine" },
    });

    fireEvent.click(
        screen.getByRole("button", { name: /^search$/i })
    );

    expect(await screen.findByText("Property 1")).toBeInTheDocument();

    expect(getProperty).toHaveBeenLastCalledWith({
        city: "Irvine",
        limit: 20,
        offset: 0,
    });

    expect(
        screen.getByRole("button", { name: /^page 1$/i })
    ).toHaveAttribute("aria-current", "page");
})

test('Pagination is hidden when there is exactly one full page', async () => {
    getProperty.mockResolvedValue({
        total: 20,
        results: Array.from({ length: 20 }, (_, index) => ({ id: index + 1 })),
    });

    render(<ListingsPage />);

    expect(await screen.findByText("Property 1")).toBeInTheDocument();

    expect(
        screen.queryByRole("navigation", {
            name: /pagination navigation/i,
        })
    ).not.toBeInTheDocument();
})

test("Preserve sorting when filters change and resets sorting on Clear", async () => {
    render(<ListingsPage />);
    await screen.findByText("Property 1");

    const sortSelect = () =>
        screen.getByRole("combobox", { name: /^sort by$/i });
    const orderButton = () =>
        within(screen.getByLabelText("Low to High")).getByRole("button");
    const cityInput = screen.getByRole("textbox", { name: /^city$/i });

    fireEvent.mouseDown(sortSelect());
    fireEvent.click(await screen.findByRole("option", { name: /^price$/i }));
    await screen.findByText("Property 1");

    expect(getProperty).toHaveBeenLastCalledWith({
        sortBy: "L_SystemPrice",
        sortOrder: "ASC",
        limit: 20,
        offset: 0,
    });

    fireEvent.click(orderButton());
    await screen.findByText("Property 1");

    expect(getProperty).toHaveBeenLastCalledWith({
        sortBy: "L_SystemPrice",
        sortOrder: "DESC",
        limit: 20,
        offset: 0,
    });

    fireEvent.change(cityInput, { target: { value: "Irvine" } });
    fireEvent.click(screen.getByRole("button", { name: /^search$/i }));
    await screen.findByText("Property 1");

    expect(getProperty).toHaveBeenLastCalledWith({
        city: "Irvine",
        sortBy: "L_SystemPrice",
        sortOrder: "DESC",
        limit: 20,
        offset: 0,
    });
    expect(sortSelect()).toHaveTextContent("Price");

    fireEvent.click(screen.getByRole("button", { name: /^clear$/i }));
    await screen.findByText("Property 1");

    expect(getProperty).toHaveBeenLastCalledWith({ limit: 20, offset: 0 });
    expect(cityInput).toHaveValue("");
    expect(sortSelect()).toHaveTextContent("Default");
    expect(orderButton()).toBeDisabled();
});