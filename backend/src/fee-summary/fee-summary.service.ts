import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Fee } from "../fees/entities/fee.entity";

@Injectable()
export class FeeSummaryService {
  constructor(
    @InjectRepository(Fee) private readonly feeRepo: Repository<Fee>,
  ) {}

  async getSummary() {
    const all = await this.feeRepo.find();
    if (all.length === 0) {
      return { paid: 0, unpaid: 0, paidPercent: 0, paidAmount: 0, unpaidAmount: 0 };
    }

    const paidRecords = all.filter((f) => f.status === "paid");
    const unpaidRecords = all.filter((f) => f.status !== "paid");
    const paid = paidRecords.length;
    const unpaid = unpaidRecords.length;
    const total = all.length;
    const paidPercent = total > 0 ? Math.round((paid / total) * 100) : 0;
    const paidAmount = paidRecords.reduce((sum, f) => sum + Number(f.amount || 0), 0);
    const unpaidAmount = unpaidRecords.reduce((sum, f) => sum + Number(f.amount || 0), 0);

    return { paid, unpaid, paidPercent, paidAmount, unpaidAmount };
  }
}

