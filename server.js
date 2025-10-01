const axios = require("axios");
const GtfsRealtimeBindings = require("gtfs-realtime-bindings");
const fs = require("fs");

// URL do feed GTFS-RT
const url = "https://servicos.cittati.com.br/GTFS-RT2/SP_RMRP/vehicle-positions";

async function fetchAndConvert() {
    try {
        const response = await axios.get(url, { responseType: "arraybuffer" });

        const feed = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(
            new Uint8Array(response.data)
        );
        console.log("Header:");
        console.dir(feed.header, { depth: null });

        console.log(`\nTotal de entidades: ${feed.entity.length}`);

        feed.entity.forEach((entity, index) => {
            console.log(`\n--- Entidade ${index + 1} (ID: ${entity.id}) ---`);
            console.dir(entity.vehicle, { depth: null }); // Mostra TUDO
        });
        const output = {
            header: {
                gtfs_realtime_version: feed.header.gtfs_realtime_version,
                timestamp: feed.header.timestamp,
            },
            entities: feed.entity.map((entity) => {
                const v = entity.vehicle;

                return {
                    id: entity.id,
                    vehicle: {
                        trip: v?.trip ? {
                            trip_id: v.trip.trip_id || null,
                            route_id: v.trip.route_id || null,
                            start_time: v.trip.start_time || null,
                            start_date: v.trip.start_date || null,
                            direction_id: v.trip.direction_id ?? null, // <- SENTIDO DA VIAGEM
                            schedule_relationship: v.trip.schedule_relationship ?? null
                        } : {},

                        vehicle: v?.vehicle ? {
                            id: v.vehicle.id || null,
                            label: v.vehicle.label || null,
                            license_plate: v.vehicle.license_plate || null
                        } : {},

                        position: v?.position ? {
                            latitude: v.position.latitude ?? null,
                            longitude: v.position.longitude ?? null,
                            bearing: v.position.bearing ?? null,
                            odometer: v.position.odometer ?? null,
                            speed: v.position.speed ?? null  // <- VELOCIDADE
                        } : {},

                        timestamp: v?.timestamp ?? null,
                        current_status: v?.current_status ?? null, // <- STATUS (STOPPED_AT, IN_TRANSIT, etc)
                        stop_id: v?.stop_id ?? null,
                        congestion_level: v?.congestion_level ?? null,
                        occupancy_status: v?.occupancy_status ?? null
                    }
                };
            }),
        };

        fs.writeFileSync("vehicle_positions.json", JSON.stringify(output, null, 2));
        console.log("Arquivo salvo como vehicle_positions.json");
    } catch (error) {
        console.error("Erro ao baixar ou processar o feed:", error);
    }
}

fetchAndConvert();