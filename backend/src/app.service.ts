import { Injectable } from "@nestjs/common";

@Injectable()
export class AppService {
  getHello() {
    return {
      status: "ok",
      service: "Enterprise ERP API",
      timestamp: new Date().toISOString(),
    };
  }

  getHealth() {
    return {
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
