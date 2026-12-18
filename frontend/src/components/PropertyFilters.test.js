import { fireEvent, render, screen, within } from "@testing-library/react";
import PropertyFilters from './PropertyFilters';
import "@testing-library/jest-dom";

const textInputs = [
    ["textbox", "City", "Irvine"],
    ["textbox", "Zipcode", "92618"],
    ["spinbutton", "Min Price", "300000"],
];

function selectOption(label, option) {
    fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
    fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: option }));
}

function fillFilters() {
    textInputs.forEach(([role, name, value]) => {
        fireEvent.change(screen.getByRole(role, { name }), { target: { value } });
    });
    selectOption(/^beds/i, "3");
    selectOption(/^baths/i, "3");
}

test("renders all filter inputs and the sort control", () => {
    render(<PropertyFilters onSearch={jest.fn()} onSortChange={jest.fn()} />);

    textInputs.forEach(([role, name]) => {
        expect(screen.getByRole(role, { name })).toBeInTheDocument();
    });
    [/^beds/i, /^baths/i, /^sort by/i].forEach((name) => {
        expect(screen.getByRole("combobox", { name })).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Search" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Clear" })).toBeEnabled();
});

test("search submits the entered values", () => {
    const onSearch = jest.fn();
    render(<PropertyFilters onSearch={onSearch} onSortChange={jest.fn()} />);
    fillFilters();

    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith({
        city: "Irvine",
        zipcode: "92618",
        minPrice: "300000",
        beds: 3,
        baths: 3,
    });
});

test("search omits blank filters", () => {
    const onSearch = jest.fn();
    render(<PropertyFilters onSearch={onSearch} onSortChange={jest.fn()} />);
    fireEvent.change(screen.getByRole("textbox", { name: "City" }), {
        target: { value: "Irvine" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onSearch).toHaveBeenCalledWith({ city: "Irvine" });
});

test("clear resets the form and calls onClear without searching", () => {
    const onSearch = jest.fn();
    const onClear = jest.fn();
    render(<PropertyFilters onSearch={onSearch} onClear={onClear} onSortChange={jest.fn()} />);
    fillFilters();

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onSearch).not.toHaveBeenCalled();
    textInputs.forEach(([role, name]) => {
        expect(screen.getByRole(role, { name }).value).toBe("");
    });
    expect(screen.getByRole("combobox", { name: /^beds/i })).toHaveTextContent(/^[\s\u200B]*$/);
    expect(screen.getByRole("combobox", { name: /^baths/i })).toHaveTextContent(/^[\s\u200B]*$/);

    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenLastCalledWith({});
});