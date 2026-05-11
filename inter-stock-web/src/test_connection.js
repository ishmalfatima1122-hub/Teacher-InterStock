import { MongoClient, ServerApiVersion } from "mongodb";
// const uri = "mongodb+srv://rahmanjawadur26_db_user:fm9eh9otUB2mXsgK%40testinterstock.aii0cv7.mongodb.net/?appName=TestInterStock";
// No ":27017" allowed here!
const uri = "mongodb+srv://rahmanjawadur26_db_user:fm9eh9otUB2mXsgK@testinterstock.aii0cv7.mongodb.net/?appName=TestInterStock";

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } catch (error) {
    console.error("Connection failed:", error);
  } finally {
    await client.close();
  }
}

run().catch(console.dir);