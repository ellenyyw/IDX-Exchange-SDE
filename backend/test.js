require("dotenv").config();

const pool = require("./db");
const express = require("express");
const request = require("supertest");
const propertiesRouter = require("./properties");

jest.mock("./db", () => ({
    query: jest.fn(),
}));

const app = express();
const basePath = "/api/properties";
app.use(basePath, propertiesRouter);

const listingId = "1118381441";
const property = {
    L_ListingID: listingId,
    L_City: "Mountain House",
    L_SystemPrice: 1000000,
    L_Keyword2: 5,
};
const properties = Array.from({ length: 30 }, (_, index) => ({
    ...property,
    L_ListingID: String(Number(listingId) + index),
}));

const propertyPath = `${basePath}/${listingId}`;
const openHousesPath = `${propertyPath}/openhouses`;

function mockPropertyList(total, results) {
    pool.query
        .mockResolvedValueOnce([[{ total }]])
        .mockResolvedValueOnce([results]);
}

describe('Properties Route Handlers', () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /api/properties', () => {
        test("pagination with correctly return first 20 of 30 properties", async () => {
            const firstPage = properties.slice(0, 20);
            mockPropertyList(properties.length, firstPage);

            const response = await request(app).get(basePath).expect(200);

            expect(response.body).toEqual({
                total: 30,
                limit: 20,
                offset: 0,
                results: firstPage,
            });
        });

        test("pagination with the final 10 properties with offset 20", async () => {
            const lastPage = properties.slice(20);
            mockPropertyList(properties.length, lastPage);

            const response = await request(app)
                .get(basePath)
                .query({ limit: 10, offset: 20 })
                .expect(200);

            expect(response.body).toEqual({
                total: 30,
                limit: 10,
                offset: 20,
                results: lastPage,
            });

            expect(pool.query).toHaveBeenNthCalledWith(
                1,
                "SELECT COUNT(*) AS total FROM rets_property",
                []
            );
            expect(pool.query).toHaveBeenNthCalledWith(
                2,
                expect.stringContaining("LIMIT ? OFFSET ?"),
                [10, 20]
            );
        });

        test("limit and offset", async () => {
            mockPropertyList(30, [property]);

            const response = await request(app)
                .get(basePath)
                .query({ limit: 10, offset: 20 })
                .expect(200);

            expect(response.body).toEqual({
                total: 30,
                limit: 10,
                offset: 20,
                results: [property],
            });

            expect(pool.query).toHaveBeenNthCalledWith(
                1,
                "SELECT COUNT(*) AS total FROM rets_property",
                []
            );
            expect(pool.query).toHaveBeenNthCalledWith(
                2,
                expect.stringContaining("LIMIT ? OFFSET ?"),
                [10, 20]
            );
        });

        test.each([
            ["city", " Irvine ", "LOWER(TRIM(L_City)) = LOWER(TRIM(?))", "Irvine"],
            ["zipcode", "01234", "L_Zip = ?", "01234"],
            ["minPrice", "300000", "L_SystemPrice >= ?", 300000],
            ["maxPrice", "2000000", "L_SystemPrice <= ?", 2000000],
            ["beds", "3", "L_Keyword2 = ?", 3],
            ["baths", "3", "LM_Dec_3 = ?", 3],
        ])("filter queries", async (filter, input, condition, value) => {
            mockPropertyList(1, [property]);

            await request(app).get(basePath).query({ [filter]: input }).expect(200);

            expect(pool.query).toHaveBeenNthCalledWith(
                1,
                expect.stringContaining(`WHERE ${condition}`),
                [value]
            );
            expect(pool.query).toHaveBeenNthCalledWith(
                2,
                expect.stringContaining(`WHERE ${condition} LIMIT ? OFFSET ?`),
                [value, 20, 0]
            );
        });

        test("combined filter", async () => {
            mockPropertyList(1, [property]);

            await request(app)
                .get(basePath)
                .query({ beds: 3, minPrice: 300000 })
                .expect(200);

            const whereClause = "WHERE L_SystemPrice >= ? AND L_Keyword2 = ?";
            expect(pool.query).toHaveBeenNthCalledWith(
                1,
                expect.stringContaining(whereClause),
                [300000, 3]
            );
            expect(pool.query).toHaveBeenNthCalledWith(
                2,
                expect.stringContaining(whereClause),
                [300000, 3, 20, 0]
            );
        });

        test("sorting feature(asc)", async () => {
            mockPropertyList(1, [property]);

            await request(app)
                .get(basePath)
                .query({ sortBy: "L_SystemPrice", sortOrder: "ASC" })
                .expect(200);

            expect(pool.query).toHaveBeenNthCalledWith(
                2,
                expect.stringContaining("ORDER BY L_SystemPrice ASC LIMIT ? OFFSET ?"),
                [20, 0]
            );
        });

        test("sorting feature(desc)", async () => {
            mockPropertyList(1, [property]);

            await request(app)
                .get(basePath)
                .query({ sortBy: "L_SystemPrice", sortOrder: "DESC" })
                .expect(200);

            expect(pool.query).toHaveBeenNthCalledWith(
                2,
                expect.stringContaining("ORDER BY L_SystemPrice DESC LIMIT ? OFFSET ?"),
                [20, 0]
            );
        });

        test.each([
            ["zero limit", { limit: 0 }],
            ["limit above 100", { limit: 101 }],
            ["negative offset", { offset: -1 }],
            ["blank city", { city: " " }],
            ["numeric city", { city: "123" }],
            ["invalid ZIP code", { zipcode: "1234" }],
            ["non-numeric minPrice", { minPrice: "abc" }],
            ["negative maxPrice", { maxPrice: -1 }],
            ["reversed price range", { minPrice: 600000, maxPrice: 300000 }],
            ["fractional beds", { beds: 2.5 }],
            ["blank baths", { baths: " " }],
            ["negative baths", { baths: -1 }],
            ["invalid sort column", { sortBy: "unknown" }],
            ["invalid sort order", { sortOrder: "up" }],
        ])("invalid inputs", async (_label, query) => {
            const response = await request(app)
                .get(basePath)
                .query(query)
                .expect(400);

            expect(response.body).toEqual({
                status: "error",
                error: expect.any(String),
            });
            expect(pool.query).not.toHaveBeenCalled();
        });

    });

    describe('GET /api/properties/:id', () => {
        test("properties return the matching property", async () => {
            pool.query.mockResolvedValueOnce([[property]]);

            const response = await request(app).get(propertyPath).expect(200);

            expect(response.body).toEqual([property]);
            expect(pool.query).toHaveBeenCalledWith(
                expect.stringContaining("WHERE L_ListingID = ?"),
                [listingId]
            );
        });

        test("properties return 404 for an unknown listing ID", async () => {
            pool.query.mockResolvedValueOnce([[]]);

            const response = await request(app).get(propertyPath).expect(404);

            expect(response.body).toEqual({
                status: "error",
                message: "Property not found",
            });
        });
    });

    describe('GET /api/properties/:id/openhouses', () => {
        test("valid open houses for an existing property", async () => {
            const events = [{
                id: 7062,
                L_ListingID: listingId,
                L_DisplayId: listingId,
                OpenHouseDate: "2026-09-20T05:00:00.000Z",
                OH_StartTime: "13:00:00",
                OH_EndTime: "16:00:00",
                all_data: JSON.stringify({
                    OpenHouseStatus: "Active",
                    OpenHouseType: "Public",
                    OpenHouseRemarks: "See the sales agent in the sales office.",
                }),
            }];
            
            pool.query
                .mockResolvedValueOnce([[{ L_ListingID: listingId }]])
                .mockResolvedValueOnce([events]);

            const response = await request(app)
                .get(`${basePath}/${listingId}/openhouses`)
                .expect(200);

            expect(response.body).toEqual(events);

            expect(pool.query).toHaveBeenNthCalledWith(
                1,
                expect.stringContaining("FROM rets_property WHERE L_ListingID = ?"),
                [listingId]
            );
            expect(pool.query).toHaveBeenNthCalledWith(
                2,
                expect.stringMatching(/FROM rets_openhouse\s+WHERE L_ListingID = \?\s+ORDER BY OpenHouseDate, OH_StartTime/),
                [listingId]
            );
        });

        test("empty open houses event for an existing property", async () => {
            pool.query
                .mockResolvedValueOnce([[property]])
                .mockResolvedValueOnce([[]]);

            const response = await request(app).get(openHousesPath).expect(200);

            expect(response.body).toEqual([]);
            expect(pool.query).toHaveBeenCalledTimes(2);
        });

        test("404 for unknown property", async () => {
            pool.query.mockResolvedValueOnce([[]]);

            const response = await request(app).get(openHousesPath).expect(404);

            expect(response.body).toEqual({
                status: "error",
                message: "Property not found",
            });
            expect(pool.query).toHaveBeenCalledTimes(1);
        });
    });

});
