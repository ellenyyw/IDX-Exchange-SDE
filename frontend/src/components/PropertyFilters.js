import { useState } from "react";
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import Button from "@mui/material/Button";
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import ArrowDropUpIcon from '@mui/icons-material/ArrowDropUp';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';

const INITIAL_FILTERS = {
    city: "",
    zipcode: "",
    minPrice: "",
    maxPrice: "",
    beds: "",
    baths: "",
};

const ROOM_OPTIONS = [1, 2, 3, 4, 5];

const SORT_OPTIONS = [
    { value: "default", label: "Default" },
    { value: "price", label: "Price" },
    { value: "beds", label: "Beds" },
    { value: "date", label: "Listing Date" },
    { value: "sqft", label: "Square Footage" },
];

export default function PropertyFilters( { onSearch, onClear, sort = "default", onSortChange, sortOrder = "ASC", onSortOrderChange } ) {
    const [filters, setFilters] = useState(INITIAL_FILTERS);

    const handleClear = () => {
        setFilters(INITIAL_FILTERS);
        onClear();
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFilters((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const getActiveFilters = () =>
        Object.fromEntries(
            Object.entries(filters).filter(([, value]) => value !== "")
        );

    const handleOrderToggle = () => {
        onSearch(getActiveFilters());
        onSortOrderChange(sortOrder === "DESC" ? "ASC" : "DESC");
    };

    const handleSortSelect = (event) => {
        onSearch(getActiveFilters());
        onSortChange(event.target.value);
    };

    return (
        <Box
            component="form"
            onSubmit={(event) => {
                event.preventDefault();
                onSearch(getActiveFilters());
            }}
            sx={{
                bgcolor: "background.paper",
                borderRadius: 2.5,
                boxShadow: 3,
                p: { xs: 2, md: 2.5 },
                "& .MuiOutlinedInput-root": { borderRadius: 2.5 },
                "& .MuiButton-root": { borderRadius: 2.5, textTransform: "none", minHeight: 40 },
            }}
        >
            {/* Filters */}
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "repeat(2, minmax(0, 1fr))",
                        sm: "repeat(3, minmax(0, 1fr))",
                        lg: "repeat(6, minmax(0, 1fr))",
                    },
                    gap: 1.5,
                }}
            >
                <TextField
                    name="city"
                    label="City"
                    type="text"
                    size="small"
                    value={filters.city}
                    onChange={handleChange}
                />

                <TextField
                    name="zipcode"
                    label="Zipcode"
                    type="text"
                    size="small"
                    value={filters.zipcode}
                    onChange={handleChange}
                />

                <TextField
                    name="minPrice"
                    label="Min Price"
                    type="number"
                    size="small"
                    value={filters.minPrice}
                    onChange={handleChange}
                />

                <TextField
                    name="maxPrice"
                    label="Max Price"
                    type="number"
                    size="small"
                    value={filters.maxPrice}
                    onChange={handleChange}
                />

                <FormControl variant="outlined" size="small">
                    <InputLabel id="beds-label">Beds</InputLabel>
                    <Select
                        labelId="beds-label"
                        name="beds"
                        value={filters.beds}
                        label="Beds"
                        onChange={handleChange}
                    >
                        <MenuItem value="">Any</MenuItem>
                        {ROOM_OPTIONS.map((n) => (<MenuItem key={n} value={n}>{n}</MenuItem>))}
                    </Select>
                </FormControl>

                <FormControl variant="outlined" size="small">
                    <InputLabel id="baths-label">Baths</InputLabel>
                    <Select
                        labelId="baths-label"
                        name="baths"
                        value={filters.baths}
                        label="Baths"
                        onChange={handleChange}
                    >
                        <MenuItem value="">Any</MenuItem>
                        {ROOM_OPTIONS.map((n) => (<MenuItem key={n} value={n}>{n}</MenuItem>))}
                    </Select>
                </FormControl>
            </Box>

            {/* Sorting */}
            <Box 
                sx={{ 
                    display: "flex",
                    flexDirection: { xs: "column", sm: "row" },
                    justifyContent: "space-between",
                    gap: 1.5,
                    mt: 2,
                    pt: 2,
                    borderTop: 1,
                    borderColor: "divider",
                }}
            >
                <Box sx={{ display: "flex", gap: 1 }}>
                    <FormControl size="small" sx={{ minWidth: { sm: 200 } }}>
                        <InputLabel id="property-sort-label">Sort by</InputLabel>
                        <Select
                            labelId="property-sort-label"
                            label="Sort by"
                            value={sort}
                            onChange={handleSortSelect}
                        >
                            {SORT_OPTIONS.map(({ value, label }) => (
                                <MenuItem key={value} value={value}>{label}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <Tooltip title={sortOrder === "ASC" ? "Low to High" : "High to Low"}>
                        <span>
                            <IconButton
                                onClick={handleOrderToggle}
                                disabled={sort === "default"}
                                sx={{ border: 1, borderRadius: 2.5, height: 40, width: 40 }}
                            >
                                {sortOrder === "ASC" ? <ArrowDropUpIcon fontSize="large" /> : <ArrowDropDownIcon fontSize="large" />}
                            </IconButton>
                        </span>
                    </Tooltip>
                </Box>

                <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                    <Button variant="outlined" onClick={handleClear} sx={{ fontWeight: 'bold' }}>Clear</Button>
                    <Button variant="contained" type="submit" sx={{ fontWeight: 'bold' }}>Search</Button>
                </Box>
            </Box>
        </Box>
    );
}