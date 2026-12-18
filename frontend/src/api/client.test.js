import { getProperty, getPropertyId, getOpenHouses } from "./client";

beforeEach(() => {
    global.fetch = jest.fn();
});

test("fetches all properties", async () => {
    const mockData = { total: 1, results: [{ id: 1 }] };

    global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockData,
    });

    const data = await getProperty();

    expect(data).toEqual(mockData);
    expect(global.fetch).toHaveBeenCalledWith("/api/properties?");
});

test("fetches properties with one filter", async () => {
    global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ total: 0, results: [] }),
    });

    await getProperty({ city: "Irvine" });

    expect(global.fetch).toHaveBeenCalledWith(
        "/api/properties?city=Irvine"
    );
});

test("fetches properties with multiple filters", async () => {
    global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ total: 0, results: [] }),
    });

    await getProperty({ city: "Irvine",  minPrice: 300000, beds: 3 });

    expect(global.fetch).toHaveBeenCalledWith(
        "/api/properties?city=Irvine&minPrice=300000&beds=3"
    );
});

test("fetches property by listing ID", async () => {
    const listingId = "1118398412";
    const mockData = {
        L_ListingID: listingId,
        L_Address: "582 Pasture Ave",
    };

    global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockData,
    });

    const data = await getPropertyId(listingId);

    expect(global.fetch).toHaveBeenCalledWith("/api/properties/1118398412");
    expect(data).toEqual(mockData);
});

test("fetches open houses event", async () => {
    const listingId = "1192891273";
    const mockData = [{
        L_ListingID: listingId,
        OpenHouseDate: "2026-12-13",
        OH_StartTime: "14:00:00",
        OH_EndTime: "16:00:00",
    }];

    global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockData,
    });

    const data = await getOpenHouses(listingId);

    expect(global.fetch).toHaveBeenCalledWith("/api/properties/1192891273/openhouses");
    expect(data).toEqual(mockData);
});