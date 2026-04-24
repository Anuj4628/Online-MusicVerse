require('dotenv').config();
const mongoose = require('mongoose');

const uri = "mongodb://anuj_admin:KSXMvpuZDYXHV3Ye@ac-tvtr1ci-shard-00-00.4xzud86.mongodb.net:27017,ac-tvtr1ci-shard-00-01.4xzud86.mongodb.net:27017,ac-tvtr1ci-shard-00-02.4xzud86.mongodb.net:27017/MusicVerse?ssl=true&replicaSet=atlas-oqxuat-shard-0&authSource=admin&retryWrites=true&w=majority&appName=MusicVerseCluster";

mongoose.connect(uri)
  .then(() => {
    console.log("Connected successfully to non-SRV URI!");
    process.exit(0);
  })
  .catch(err => {
    console.error("Connection failed:", err);
    process.exit(1);
  });