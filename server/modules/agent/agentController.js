const { Agent, Brand, BrandAgent } = require('../../config/masterModels');
const { getBrandConnection } = require('../../config/database');
const { DataTypes } = require('sequelize');

const createAgent = async (req, res) => {
  try {
    const { name, description, columns } = req.body;

    const existingAgent = await Agent.findOne({ where: { name } });
    if (existingAgent) {
      return res.status(400).json({ error: 'Agent already exists' });
    }

    const agent = await Agent.create({
      name,
      description,
      columns
    });

    res.status(201).json({
      message: 'Agent created successfully',
      agent
    });
  } catch (error) {
    console.error('Create agent error:', error);
    res.status(500).json({ error: 'Failed to create agent' });
  }
};

const getAllAgents = async (req, res) => {
  try {
    const agents = await Agent.findAll({
      order: [['createdAt', 'DESC']]
    });
    res.json(agents);
  } catch (error) {
    console.error('Get agents error:', error);
    res.status(500).json({ error: 'Failed to get agents' });
  }
};

const assignAgentToBrand = async (req, res) => {
  try {
    const { brand_id, agent_id } = req.body;

    const brand = await Brand.findByPk(brand_id);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const agent = await Agent.findByPk(agent_id);
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const existing = await BrandAgent.findOne({
      where: { brand_id, agent_id }
    });

    if (existing) {
      return res.status(400).json({ error: 'Agent already assigned to brand' });
    }

    await BrandAgent.create({ brand_id, agent_id });

    const brandDb = getBrandConnection(brand.db_name);
    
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

    const brandAgentEntry = await BrandAgentModel.create({
      brand_id,
      agent_id
    });

    const tableSchema = {};
    agent.columns.forEach(col => {
      tableSchema[col.name] = {
        type: DataTypes[col.type.toUpperCase()] || DataTypes.STRING
      };
    });

    const tableName = agent.name.replace(/[^a-zA-Z0-9]/g, '_');
    const DynamicModel = brandDb.define(tableName, {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      ...tableSchema,
      month: DataTypes.STRING,
      year: DataTypes.STRING,
      file_type: DataTypes.STRING,
      inventory_type: DataTypes.STRING,
      created_at: DataTypes.DATE
    }, {
      tableName: tableName.toLowerCase(),
      timestamps: false
    });

    await brandDb.sync();

    res.json({ message: 'Agent assigned to brand successfully' });
  } catch (error) {
    console.error('Assign agent error:', error);
    res.status(500).json({ error: 'Failed to assign agent' });
  }
};

const getBrandAgents = async (req, res) => {
  try {
    const { brandId } = req.params;

    // Get all brand_agent relationships for this brand
    const brandAgents = await BrandAgent.findAll({
      where: { brand_id: brandId }
    });

    if (brandAgents.length === 0) {
      return res.json([]);
    }

    // Get the agent IDs
    const agentIds = brandAgents.map(ba => ba.agent_id);

    // Fetch the actual agents
    const agents = await Agent.findAll({
      where: {
        id: agentIds
      }
    });

    res.json(agents);
  } catch (error) {
    console.error('Get brand agents error:', error);
    res.status(500).json({ error: 'Failed to get brand agents' });
  }
};

module.exports = {
  createAgent,
  getAllAgents,
  assignAgentToBrand,
  getBrandAgents
};