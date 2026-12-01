# `@cosmodrome/contracts`

Single source of truth for Cosmodrome domain constants, island metadata, audio biome profiles, RabbitMQ event routing keys, session payloads, and edge telemetry snapshots.

Every app (`apps/*`) and TypeScript package (`packages/*`) imports these contracts rather than duplicating strings or magic constants.
