const { getBrandConnection } = require('../../../config/database');
const { Brand, Agent } = require('../../../config/masterModels');
const { DataTypes } = require('sequelize');
const xlsx = require('xlsx');
const { processMacros } = require('../processors/macrosProcessorB2C');
const { processMacrosB2B } = require('../processors/macrosProcessorB2B');
const XLSX = require('xlsx-js-style');
const path = require('path');
const fs = require('fs');

const uploadSkuMaster = async (req, res) => {
  try {
    const { brandId, agentId } = req.params;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const brand = await Brand.findByPk(brandId);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    const brandDb = getBrandConnection(brand.db_name);
    
    const BrandAgentModel = brandDb.define('BrandAgent', {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      brand_id: DataTypes.UUID,
      agent_id: DataTypes.UUID,
      sku_master: DataTypes.JSONB,
      ledger_master: DataTypes.JSONB
    }, {
      tableName: 'brand_agents',
      timestamps: true
    });

    const brandAgent = await BrandAgentModel.findOne({
      where: { brand_id: brandId, agent_id: agentId }
    });

    if (!brandAgent) {
      return res.status(404).json({ error: 'Agent not assigned to brand' });
    }

    await brandAgent.update({ sku_master: data });

    res.json({ message: 'SKU Master uploaded successfully', count: data.length });
  } catch (error) {
    console.error('Upload SKU Master error:', error);
    res.status(500).json({ error: 'Failed to upload SKU Master' });
  }
};

const uploadLedgerMaster = async (req, res) => {
  try {
    const { brandId, agentId } = req.params;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const brand = await Brand.findByPk(brandId);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    const brandDb = getBrandConnection(brand.db_name);
    
    const BrandAgentModel = brandDb.define('BrandAgent', {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      brand_id: DataTypes.UUID,
      agent_id: DataTypes.UUID,
      sku_master: DataTypes.JSONB,
      ledger_master: DataTypes.JSONB
    }, {
      tableName: 'brand_agents',
      timestamps: true
    });

    const brandAgent = await BrandAgentModel.findOne({
      where: { brand_id: brandId, agent_id: agentId }
    });

    if (!brandAgent) {
      return res.status(404).json({ error: 'Agent not assigned to brand' });
    }

    await brandAgent.update({ ledger_master: data });

    res.json({ message: 'Ledger Master uploaded successfully', count: data.length });
  } catch (error) {
    console.error('Upload Ledger Master error:', error);
    res.status(500).json({ error: 'Failed to upload Ledger Master' });
  }
};

const getMasterData = async (req, res) => {
  try {
    const { brandId, agentId } = req.params;

    const brand = await Brand.findByPk(brandId);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const brandDb = getBrandConnection(brand.db_name);
    
    const BrandAgentModel = brandDb.define('BrandAgent', {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      brand_id: DataTypes.UUID,
      agent_id: DataTypes.UUID,
      sku_master: DataTypes.JSONB,
      ledger_master: DataTypes.JSONB
    }, {
      tableName: 'brand_agents',
      timestamps: true
    });

    const brandAgent = await BrandAgentModel.findOne({
      where: { brand_id: brandId, agent_id: agentId }
    });

    if (!brandAgent) {
      return res.status(404).json({ error: 'Agent not assigned to brand' });
    }

    res.json({
      sku_master: brandAgent.sku_master || [],
      ledger_master: brandAgent.ledger_master || []
    });
  } catch (error) {
    console.error('Get master data error:', error);
    res.status(500).json({ error: 'Failed to get master data' });
  }
};

const generateWorkingFile = async (req, res) => {
  try {
    const { brandId, agentId } = req.params;
    const { month, year, file_type, inventory_type } = req.body;
    
    console.log('Generate Request:', { month, year, file_type, inventory_type });
    
    if (!req.file) {
      return res.status(400).json({ error: 'No sales file uploaded' });
    }

    const brand = await Brand.findByPk(brandId);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const agent = await Agent.findByPk(agentId);
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const brandDb = getBrandConnection(brand.db_name);
    
    const BrandAgentModel = brandDb.define('BrandAgent', {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      brand_id: DataTypes.UUID,
      agent_id: DataTypes.UUID,
      sku_master: DataTypes.JSONB,
      ledger_master: DataTypes.JSONB
    }, {
      tableName: 'brand_agents',
      timestamps: true
    });

    const brandAgent = await BrandAgentModel.findOne({
      where: { brand_id: brandId, agent_id: agentId }
    });

    if (!brandAgent || !brandAgent.sku_master || !brandAgent.ledger_master) {
      return res.status(400).json({ error: 'Master data not uploaded. Please upload SKU and Ledger master files first.' });
    }

    // Use appropriate processor based on file_type
    const useInventory = inventory_type === 'With';
    const dateString = `${year}-${month}-01`;
    
    console.log(`Processing with ${file_type === 'B2B' ? 'B2B' : 'B2C'} processor...`);
    
    let result;
    if (file_type === 'B2B') {
      result = await processMacrosB2B(
        req.file.buffer,
        null,
        brand.name,
        dateString,
        brandAgent.sku_master,
        brandAgent.ledger_master,
        useInventory
      );
    } else {
      result = await processMacros(
        req.file.buffer,
        null,
        brand.name,
        dateString,
        brandAgent.sku_master,
        brandAgent.ledger_master,
        useInventory
      );
    }

    // Convert the outputWorkbook (XLSX format) to buffer
    const outputBuffer = XLSX.write(result.outputWorkbook, {
      type: 'buffer',
      bookType: 'xlsx'
    });

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${brand.name}_${agent.name}_${file_type}_${month}_${year}_${timestamp}.xlsx`;
    const outputPath = path.join(__dirname, '../../../output', filename);

    // Save file to output folder
    fs.writeFileSync(outputPath, outputBuffer);
    console.log(`File saved: ${outputPath}`);

    const tableName = agent.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    
    const WorkingFileModel = brandDb.define(tableName, {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      month: DataTypes.STRING,
      year: DataTypes.STRING,
      file_type: DataTypes.STRING,
      inventory_type: DataTypes.STRING,
      filename: DataTypes.STRING,
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
      }
    }, {
      tableName: tableName,
      timestamps: false
    });

    await brandDb.sync({ alter: true });

    const workingFile = await WorkingFileModel.create({
      month,
      year,
      file_type,
      inventory_type,
      filename
    });

    res.json({
      message: 'Working file generated successfully',
      fileId: workingFile.id,
      recordCount: result.pivotData.length
    });
  } catch (error) {
    console.error('Generate working file error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Failed to generate working file', 
      details: error.message 
    });
  }
};

const getWorkingFiles = async (req, res) => {
  try {
    const { brandId, agentId } = req.params;

    const brand = await Brand.findByPk(brandId);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const agent = await Agent.findByPk(agentId);
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const brandDb = getBrandConnection(brand.db_name);
    const tableName = agent.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();

    const WorkingFileModel = brandDb.define(tableName, {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      month: DataTypes.STRING,
      year: DataTypes.STRING,
      file_type: DataTypes.STRING,
      inventory_type: DataTypes.STRING,
      filename: DataTypes.STRING,
      created_at: DataTypes.DATE
    }, {
      tableName: tableName,
      timestamps: false
    });

    const files = await WorkingFileModel.findAll({
      attributes: ['id', 'month', 'year', 'file_type', 'inventory_type', 'filename', 'created_at'],
      order: [['created_at', 'DESC']]
    });

    res.json(files);
  } catch (error) {
    console.error('Get working files error:', error);
    res.status(500).json({ error: 'Failed to get working files' });
  }
};

const downloadWorkingFile = async (req, res) => {
  try {
    const { brandId, agentId, fileId } = req.params;

    const brand = await Brand.findByPk(brandId);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const agent = await Agent.findByPk(agentId);
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const brandDb = getBrandConnection(brand.db_name);
    const tableName = agent.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();

    const WorkingFileModel = brandDb.define(tableName, {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      month: DataTypes.STRING,
      year: DataTypes.STRING,
      file_type: DataTypes.STRING,
      inventory_type: DataTypes.STRING,
      filename: DataTypes.STRING,
      created_at: DataTypes.DATE
    }, {
      tableName: tableName,
      timestamps: false
    });

    const file = await WorkingFileModel.findByPk(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (!file.filename) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    const filePath = path.join(__dirname, '../../../output', file.filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    res.download(filePath, file.filename, (err) => {
      if (err) {
        console.error('Download error:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to download file' });
        }
      }
    });
  } catch (error) {
    console.error('Download working file error:', error);
    res.status(500).json({ error: 'Failed to download file' });
  }
};

const deleteWorkingFile = async (req, res) => {
  try {
    const { brandId, agentId, fileId } = req.params;

    const brand = await Brand.findByPk(brandId);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const agent = await Agent.findByPk(agentId);
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const brandDb = getBrandConnection(brand.db_name);
    const tableName = agent.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();

    const WorkingFileModel = brandDb.define(tableName, {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      month: DataTypes.STRING,
      year: DataTypes.STRING,
      file_type: DataTypes.STRING,
      inventory_type: DataTypes.STRING,
      filename: DataTypes.STRING,
      created_at: DataTypes.DATE
    }, {
      tableName: tableName,
      timestamps: false
    });

    const file = await WorkingFileModel.findByPk(fileId);
    
    if (file && file.filename) {
      const filePath = path.join(__dirname, '../../../output', file.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Deleted file: ${filePath}`);
      }
    }

    const deleted = await WorkingFileModel.destroy({
      where: { id: fileId }
    });

    if (!deleted) {
      return res.status(404).json({ error: 'File record not found' });
    }

    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('Delete working file error:', error);
    res.status(500).json({ error: 'Failed to delete file' });
  }
};

module.exports = {
  uploadSkuMaster,
  uploadLedgerMaster,
  getMasterData,
  generateWorkingFile,
  getWorkingFiles,
  downloadWorkingFile,
  deleteWorkingFile
};
