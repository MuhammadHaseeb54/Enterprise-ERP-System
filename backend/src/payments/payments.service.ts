import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Payment } from "./entities/payment.entity";

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
  ) {}

  getRecent(limit = 5) {
    return this.paymentRepo.find({
      order: { paidAt: "DESC" },
      take: limit,
    });
  }

  getAll() {
    return this.paymentRepo.find({ order: { paidAt: "DESC" } });
  }
}
