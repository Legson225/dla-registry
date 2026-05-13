const { S3Client } = require('@aws-sdk/client-s3');
const { config } = require('./index');
const logger = require('../utils/logger');

let s3Client = null;

const getS3Client = () => {
  if (!s3Client) {
    if (!config.storage.accessKey) {
      logger.warn('S3 not configured - file storage disabled');
      return null;
    }
    s3Client = new S3Client({
      region: config.storage.region,
      credentials: {
        accessKeyId: config.storage.accessKey,
        secretAccessKey: config.storage.secretKey,
      },
    });
  }
  return s3Client;
};

module.exports = { getS3Client };
