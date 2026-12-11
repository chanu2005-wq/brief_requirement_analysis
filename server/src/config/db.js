import mongoose from 'mongoose'

let isConnected = false

const MONGODB_OPTIONS = {
  autoIndex: true,
  serverSelectionTimeoutMS: 30000,
  connectTimeoutMS: 30000,
  socketTimeoutMS: 45000,
}

export const connectDB = async (uri = process.env.MONGODB_URI) => {
  if (isConnected) {
    return mongoose.connection
  }

  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not defined')
  }

  // Validate URI format (must be mongodb:// or mongodb+srv://)
  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    throw new Error(
      'Invalid MONGODB_URI: must start with mongodb:// or mongodb+srv://'
    )
  }

  // Never log the URI or credentials
  const safeUri = uri.replace(/:(.*?)@/, ':****@')

  try {
    await mongoose.connect(uri, MONGODB_OPTIONS)

    isConnected = true

    mongoose.connection.on('disconnected', () => {
      isConnected = false
    })

    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err.message)
    })

    console.log(`MongoDB connected: ${safeUri}`)
    return mongoose.connection
  } catch (err) {
    isConnected = false

    // Provide safe, actionable error messages without exposing credentials
    let message = err.message || 'Failed to connect to MongoDB'
    if (err.name === 'MongoServerSelectionError') {
      message =
        'Unable to reach MongoDB. Check MONGODB_URI, network access (IP allowlist), and DNS/SRV resolution.'
    } else if (err.name === 'MongoAuthError') {
      message = 'MongoDB authentication failed. Check username and password in MONGODB_URI.'
    } else if (err.name === 'MongoParseError') {
      message = 'Invalid MONGODB_URI format. Check the connection string syntax.'
    }

    console.error('Failed to connect to MongoDB:', message)
    const enhancedError = new Error(message)
    enhancedError.cause = err
    throw enhancedError
  }
}

export const getConnectionState = () => {
  const state = mongoose.connection.readyState
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' }
  return states[state] || 'unknown'
}

export const disconnectDB = async () => {
  if (isConnected) {
    await mongoose.disconnect()
    isConnected = false
    console.log('MongoDB disconnected')
  }
}
