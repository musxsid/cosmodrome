# `@archipelago/contracts`

Single source of truth for domain constants, island metadata, audio biome definitions, RabbitMQ event routing keys, and shared schemas.

Every app (`apps/*`) and TypeScript microservice (`services/*`) imports these contracts rather than duplicating strings or magic constants.
