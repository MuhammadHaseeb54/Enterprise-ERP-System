const { NestFactory } = require("@nestjs/core");
const { ExpressAdapter } = require("@nestjs/platform-express");
const express = require("express");

let cachedServer;

async function bootstrapServer() {
  if (!cachedServer) {
    const expressApp = express();
    const { AppModule } = require("../dist/app.module");
    const { AppValidationPipe } = require("../dist/common/pipes/validation.pipe");
    const { HttpExceptionFilter } = require("../dist/common/filters/http-exception.filter");

    const app = await NestFactory.create(AppModule, new ExpressAdapter(expressApp));

    app.setGlobalPrefix("api", {
      exclude: ["/", "health"],
    });

    app.useGlobalPipes(AppValidationPipe);
    app.useGlobalFilters(new HttpExceptionFilter());

    app.enableCors({
      origin: true,
      credentials: true,
      methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Accept", "Authorization"],
    });

    await app.init();
    cachedServer = expressApp;
  }
  return cachedServer;
}

module.exports = async (req, res) => {
  const server = await bootstrapServer();
  return server(req, res);
};
