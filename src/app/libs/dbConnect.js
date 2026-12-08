import mongoose from "mongoose";

// 1. Get Connection String
const MONGOBD_URL = process.env.MONGODB_URL;

// 2. If there is not any connection string throw an Error
if (!MONGOBD_URL) {
  throw new Error("Please define MONGODB_URL in .env.local");
}

// 3. Set Global object called mongoose
let cached = global.mongoose;

// 4. If its not there then create one
if (!cached) {
  cached = global.mongoose = {
    conn: null, // Connection
    promise: null,
  };
}

// 5. Establish Connection
async function dbConnect() {
  // If there is a connection defined then no need to make new connection
  if (cached.conn) {
    return cached.conn;
  }

  // if Not, then create a new connection and save its promise to the promise val inside obj
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGOBD_URL).then((mongoose) => {
      return mongoose;
    });
  }

  // Await for making the promise and set the connection to cached.conn
  cached.conn = await cached.promise;
  return cached.conn;
}

export default dbConnect;
