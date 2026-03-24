const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config();

// Master database connection
const masterSequelize = new Sequelize(
  process.env.DB_NAME_MASTER,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'postgres',
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Brand database connection pool
const brandConnections = {};

const getBrandConnection = (dbName) => {
  if (!brandConnections[dbName]) {
    brandConnections[dbName] = new Sequelize(
      dbName,
      process.env.DB_USER,
      process.env.DB_PASSWORD,
      {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        dialect: 'postgres',
        logging: false,
        pool: {
          max: 5,
          min: 0,
          acquire: 30000,
          idle: 10000
        }
      }
    );
  }
  return brandConnections[dbName];
};

const createBrandDatabase = async (dbName) => {
  const adminSequelize = new Sequelize(
    'postgres',
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      dialect: 'postgres',
      logging: false
    }
  );

  try {
    await adminSequelize.query(`CREATE DATABASE "${dbName}"`);
    console.log(`Database ${dbName} created successfully`);
  } catch (error) {
    if (error.message.includes('already exists')) {
      console.log(`Database ${dbName} already exists`);
    } else {
      throw error;
    }
  } finally {
    await adminSequelize.close();
  }
};

module.exports = {
  masterSequelize,
  getBrandConnection,
  createBrandDatabase
};