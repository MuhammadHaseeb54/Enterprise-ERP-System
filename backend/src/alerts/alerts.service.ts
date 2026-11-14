import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Alert } from "./entities/alert.entity";

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert) private readonly alertRepo: Repository<Alert>,
  ) {}

  getAlerts() {
    return this.alertRepo.find({ order: { createdAt: "DESC" } });
  }
}
