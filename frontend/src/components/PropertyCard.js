import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import CardActionArea from '@mui/material/CardActionArea';
import Box from '@mui/material/Box';
import { Link } from "react-router";
import PropertyImageCarousel from './PropertyImageCarousel';
import PropTypes from "prop-types";

export const formatDate = (isoString) => {
  if (!isoString) return "";
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
};

function Stat({ value, label }) {
  return (
    <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
      <Box component="span" sx={{ fontWeight: 'bold' }}>{value ?? "—"}</Box>
      {" "}{label}
    </Box>
  );
}

Stat.propTypes = {
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  label: PropTypes.string.isRequired,
};

function PropertyCard( {property} ) {
  const detailPagePath = `/property/${property.L_ListingID}`;
  const listingDate = formatDate(property.OnMarketDate);

  const stats = [
    { value: property.L_Keyword2, label: "beds" },
    { value: property.LM_Dec_3, label: "baths" },
    {
      value: property.LM_Int2_3 != null
        ? Number(property.LM_Int2_3).toLocaleString("en-US")
        : null,
      label: "sqft",
    },
  ];

  return (
    <Card sx={{ width: '100%', borderRadius: 2.5 }}>
      <PropertyImageCarousel
        key={property.L_ListingID}
        photosJson={property.L_Photos}
        detailPagePath={detailPagePath}
      />
      <CardActionArea component={Link} to={detailPagePath}>
        <CardContent sx={{ pt: 2}}>
          {/* Price */}
          <Typography sx={{ fontWeight: 800, fontSize: 24, lineHeight: 1.2 }}>
            {property.L_SystemPrice == null
              ? "Price unavailable"
              : Number(property.L_SystemPrice).toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                })}
          </Typography>
          {/* Beds | Baths | Sqft */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              mt: 0.5,
              fontSize: 16,
            }}
          >
            {stats.map((s, i) => (
              <Box key={s.label} sx={{ display: 'flex', alignItems: 'center' }}>
                {i > 0 && (
                  <Box
                    component="span"
                    sx={{ mx: 1, height: '16px', borderLeft: '1px solid', borderColor: 'grey.500' }}
                  />
                )}
                <Stat value={s.value} label={s.label} />
              </Box>
            ))}
          </Box>
          {/* Address */}
          <Typography sx={{ mt: 0.5, fontSize: 16}}>{property.L_Address}</Typography>
          <Typography sx={{ fontSize: 16}}>{property.L_City}, {property.L_State} {property.L_Zip}</Typography>
          {/* Listing Date */}
          <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mt: 0.25 }}>
            Listing Date: {listingDate ?? "-"} 
          </Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

PropertyCard.propTypes = {
  property: PropTypes.object.isRequired,
};

export default PropertyCard;
