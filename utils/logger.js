// utils/logger.js - Centralized logging utility using Winston
const winston = require('winston');
const path = require('path');
const fs = require('fs');
const config = require('../config/testConfig');

// Ensure logs directory exists
if (!fs.existsSync(config.reporting.logsDir)) {
  fs.mkdirSync(config.reporting.logsDir, { recursive: true });
}

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    return `${timestamp} [${level.toUpperCase()}]: ${stack || message}`;
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  transports: [
    // Console output
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        logFormat
      )
    }),
    // File output - all logs
    new winston.transports.File({
      filename: path.join(config.reporting.logsDir, 'test-execution.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // File output - errors only
    new winston.transports.File({
      filename: path.join(config.reporting.logsDir, 'errors.log'),
      level: 'error',
      maxsize: 5242880,
      maxFiles: 5
    })
  ]
});

// Add test-specific logging methods
logger.testStart = (testName) => {
  logger.info(`---------- TEST STARTED: ${testName} ----------`);
};

logger.testEnd = (testName, status) => {
  logger.info(`---------- TEST ${status.toUpperCase()}: ${testName} ----------`);
};

logger.stepInfo = (step) => {
  logger.info(`STEP: ${step}`);
};

module.exports = logger;