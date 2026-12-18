# IDX-Exchange-SDE

A Zillow/Redfin-style full-stack property search application built from scratch. Browse california real estate listings with filters and sorting, then open a 
property's detail page to view its photos, location on a map, and upcoming open house event.

![App Screenshot](listing_page.png)

## Built With

- **Frontend** — React `^19.3.1`
- **Backend** — Node.js + Express `^5.2.1`
- **Database** — MySQL8 running in Docker
  
- **Testing**: Jest `^30.5.2` + Supertest `^7.3.2` + React Testing Library `^16.3.3`

## Getting Started

1. Start MySQL and import data

```bash
docker run -d \
  --name idx-mysql-local \
  -e MYSQL_ROOT_PASSWORD=password \
  -e MYSQL_DATABASE=rets \
  -p 3306:3306 \
  mysql:8.0

docker exec -i idx-mysql-local mysql -uroot -ppassword rets < <path-to-data-table>.sql
```

2. Start backend

```bash
cd backend
npm install
npm run dev
```
Verify the database connection at <http://localhost:5000/api/health>

3. Start the frontend

```bash
cd frontend
npm install
npm start
```
Open React App at <http://localhost:3000>
 
## Database Schema

**Database** — `rets`

| Table | Stores | Key columns |
| --- | --- | --- |
| `rets_property` | Property listings | `L_ListingID` (listing ID), `L_Address`, `L_City`, `L_State`, `L_Zip`, `L_SystemPrice` (price), `L_Keyword2` (beds), `LM_Dec_3` (baths), `LM_Int2_3` (square footage), `L_Photos` (JSON array of photo URLs), `LMD_MP_Latitude`, `LMD_MP_Longitude`, `L_Remarks`, `YearBuilt`, `LotSizeAcres` |
| `rets_openhouse` | Open house events | `L_ListingID`, `OpenHouseDate`, `OH_StartTime`, `OH_EndTime`, `all_data` (JSON containing `OpenHouseRemarks` and other event fields) |

**Relationship** — One property listing can have zero or one open house event. The tables are linked by `L_ListingID`.

## API reference

Base URL: `http://localhost:5000`

### GET /api/health
- Checks MySQL connection

Example Request:
```bash
curl 'http://localhost:5000/api/health'
```
Example Response: 
```json
{"status":"ok","database":"connected"}
```

### GET /api/properties
- Returns a paginated list of properties

Example Request:
```bash
curl 'http://localhost:5000//api/properties?city=Irvine&minPrice=300000&beds=3&limit=20&offset=0'
```
Example Response: 
```json
{ "total": 87, "limit": 20, "offset": 0, "results": [...] }
```

### `GET /api/properties/:id`
- Returns a single property by listing ID

Example Request:
```bash
curl 'http://localhost:5000//api/properties/1118398412'
```
Example Response: 
```json
{ "id": 93, "L_ListingID": "1118398412", ... }
```

### `GET /api/properties/:id/openhouses`
- Returns a paginated list of properties

Example Request:
```bash
curl 'http://localhost:5000//api/properties/1192891273/openhouses
```
Example Response: 
```json
{ "id": 1, "L_ListingID": "1192891273", ... , "OpenHouseDate": "...", ... }
```

## Known Issues and Future Improvements

### Known Issues

- **Listing state is lost on return:** navigating back from a property detail page resets the listings to the first page and clears the active filters and sort settings.
- **Fixed Beds and Baths options:** both filters only offer values from 1 to 5 and match the selected value exactly, with no way to enter a custom number or search for a minimum such as “3 or more.”

### Planned Improvements

- Preserve the search state and restore the previous view when returning from a detail page.
- Make the Beds and Baths filters more flexible.
- Add a Favorites feature that lets users save listings and revisit them later.
- Add an open house calendar so users can browse upcoming open houses by date instead of looking through individual listings.