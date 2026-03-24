const { Brand, BrandUser, Agent, BrandAgent, User } = require('../../config/masterModels');
const { createBrandDatabase, getBrandConnection } = require('../../config/database');
const { DataTypes } = require('sequelize');

const createBrand = async (req, res) => {
  try {
    const { name, description, image_url } = req.body;

    const db_name = `colonel_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

    const existingBrand = await Brand.findOne({ where: { name } });
    if (existingBrand) {
      return res.status(400).json({ error: 'Brand already exists' });
    }

    await createBrandDatabase(db_name);

    const brand = await Brand.create({
      name,
      description,
      image_url,
      db_name
    });

    const brandDb = getBrandConnection(db_name);
    
    const BrandAgentModel = brandDb.define('BrandAgent', {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      brand_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      agent_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      sku_master: {
        type: DataTypes.JSONB
      },
      ledger_master: {
        type: DataTypes.JSONB
      }
    }, {
      tableName: 'brand_agents',
      timestamps: true
    });

    await brandDb.sync();

    res.status(201).json({
      message: 'Brand created successfully',
      brand
    });
  } catch (error) {
    console.error('Create brand error:', error);
    res.status(500).json({ error: 'Failed to create brand' });
  }
};

const getAllBrands = async (req, res) => {
  try {
    const brands = await Brand.findAll({
      order: [['createdAt', 'DESC']]
    });
    res.json(brands);
  } catch (error) {
    console.error('Get brands error:', error);
    res.status(500).json({ error: 'Failed to get brands' });
  }
};

const getUserBrands = async (req, res) => {
  try {
    const userId = req.user.id;
    
    if (req.user.role === 'admin') {
      const brands = await Brand.findAll();
      return res.json(brands);
    }

    const brandUsers = await BrandUser.findAll({
      where: { user_id: userId }
    });

    const brandIds = brandUsers.map(bu => bu.brand_id);

    const brands = await Brand.findAll({
      where: {
        id: brandIds
      }
    });

    res.json(brands);
  } catch (error) {
    console.error('Get user brands error:', error);
    res.status(500).json({ error: 'Failed to get user brands' });
  }
};

const getBrandById = async (req, res) => {
  try {
    const { id } = req.params;
    const brand = await Brand.findByPk(id);
    
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    res.json(brand);
  } catch (error) {
    console.error('Get brand error:', error);
    res.status(500).json({ error: 'Failed to get brand' });
  }
};

const assignUserToBrand = async (req, res) => {
  try {
    const { brand_id, user_id } = req.body;

    const existing = await BrandUser.findOne({
      where: { brand_id, user_id }
    });

    if (existing) {
      return res.status(400).json({ error: 'User already assigned to brand' });
    }

    await BrandUser.create({ brand_id, user_id });

    res.json({ message: 'User assigned to brand successfully' });
  } catch (error) {
    console.error('Assign user error:', error);
    res.status(500).json({ error: 'Failed to assign user' });
  }
};

const getBrandUsers = async (req, res) => {
  try {
    const { brandId } = req.params;

    const users = await User.findAll({
      include: [{
        model: Brand,
        through: {
          where: { brand_id: brandId },
          attributes: []
        },
        attributes: []
      }]
    });

    res.json(users);
  } catch (error) {
    console.error('Get brand users error:', error);
    res.status(500).json({ error: 'Failed to get brand users' });
  }
};

module.exports = {
  createBrand,
  getAllBrands,
  getUserBrands,
  getBrandById,
  assignUserToBrand,
  getBrandUsers
};