package com.sample.aquanova.services;

import org.springframework.stereotype.Service;

import com.sample.aquanova.models.WaterIssue;

@Service
public class LocationVerificationService {

    private static final double EARTH_RADIUS = 6371000;

    private static final double ALLOWED_DISTANCE = 100;

    public double verifyLocation(
            WaterIssue issue,
            Double latitude,
            Double longitude) {

        validateCoordinates(latitude, longitude);

        validateCoordinates(
                issue.getLatitude(),
                issue.getLongitude());

        double distance = calculateDistance(
                issue.getLatitude(),
                issue.getLongitude(),
                latitude,
                longitude);

        if (distance > ALLOWED_DISTANCE) {

            throw new IllegalArgumentException(
                    "Repair location is outside the allowed radius. "
                    + "Distance: " + Math.round(distance)
                    + " metres. Allowed: 100 metres.");
        }

        return distance;
    }

    private void validateCoordinates(
            Double latitude, Double longitude) {

        if (latitude == null || longitude == null
                || !Double.isFinite(latitude)
                || !Double.isFinite(longitude)
                || latitude < -90 || latitude > 90
                || longitude < -180 || longitude > 180) {

            throw new IllegalArgumentException(
                    "Invalid GPS coordinates");
        }
    }

    public double calculateDistance(
            double lat1, double lon1,
            double lat2, double lon2) {

        double latDistance =
                Math.toRadians(lat2 - lat1);

        double lonDistance =
                Math.toRadians(lon2 - lon1);

        double a =
                Math.sin(latDistance / 2)
                * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2)
                * Math.sin(lonDistance / 2);

        a = Math.max(0, Math.min(1, a));

        double c = 2 * Math.atan2(
                Math.sqrt(a),
                Math.sqrt(1 - a));

        return EARTH_RADIUS * c;
    }
}