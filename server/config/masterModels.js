const { DataTypes } = require('sequelize');
const { masterSequelize } = require('./database');

// User Model
const User = masterSequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
    type: DataTypes.ENUM('admin', 'accountant', 'brand_executive'),
    allowNull: false
  }
}, {
  tableName: 'users',
  timestamps: true
});

// Brand Model
const Brand = masterSequelize.define('Brand', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT
  },
  image_url: {
    type: DataTypes.STRING
  },
  db_name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  }
}, {
  tableName: 'brands',
  timestamps: true
});

// Agent Model
const Agent = masterSequelize.define('Agent', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT
  },
  columns: {
    type: DataTypes.JSONB,
    allowNull: false
  }
}, {
  tableName: 'agents',
  timestamps: true
});

// BrandUser Model
const BrandUser = masterSequelize.define('BrandUser', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  brand_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Brand,
      key: 'id'
    }
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  }
}, {
  tableName: 'brand_users',
  timestamps: true
});

// BrandAgent Model
const BrandAgent = masterSequelize.define('BrandAgent', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  brand_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Brand,
      key: 'id'
    }
  },
  agent_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Agent,
      key: 'id'
    }
  }
}, {
  tableName: 'brand_agents',
  timestamps: true
});

// Associations
Brand.belongsToMany(User, { through: BrandUser, foreignKey: 'brand_id' });
User.belongsToMany(Brand, { through: BrandUser, foreignKey: 'user_id' });

Brand.belongsToMany(Agent, { through: BrandAgent, foreignKey: 'brand_id' });
Agent.belongsToMany(Brand, { through: BrandAgent, foreignKey: 'agent_id' });

module.exports = {
  User,
  Brand,
  Agent,
  BrandUser,
  BrandAgent
};