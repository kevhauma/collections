# Platform: overview

Prefix `PLAT`. Stack proof, project skeleton, database and deployment. Design: [technical-design.md § Stack](../technical-design.md#stack).

- [x] [TICKET-PLAT-01](./tickets/TICKET-PLAT-01-stack-spike.md): Stack spike, throwaway (§ Stack, ADR 0001/0002). Independent, do first · v1
- [x] [TICKET-PLAT-02](./tickets/TICKET-PLAT-02-project-scaffold.md): Project scaffold (§ Stack). Needs TICKET-PLAT-01 · v1
- [x] [TICKET-PLAT-03](./tickets/TICKET-PLAT-03-database-and-migrations.md): Database, migrations, initial schema (§ Data model, ADR 0003). Needs TICKET-PLAT-02 · v1
- [x] [TICKET-PLAT-04](./tickets/TICKET-PLAT-04-docker-deployment.md): Docker image and deploy notes (§ Stack: Deploy). Needs TICKET-PLAT-02, TICKET-PLAT-03 · v1
- [ ] [TICKET-PLAT-05](./tickets/TICKET-PLAT-05-jacket-tracking.md): Usage tracking with jacket (jacket DESIGN.md § Integration). Needs jacket deployed (jacket INF-2) · _unreleased_
