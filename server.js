require('dotenv').config()
const express = require('express');
const app = express();
const connectDB = require('./src/config/db');
const chatRoutes = require('./src/routes/chatRoutes');

connectDB()

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/api/chat', chatRoutes);

app.listen(3000, () => {
    console.log('Server is running on port 3000');
})