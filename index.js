const express = require('express')
const cors = require('cors')
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const admin = require("firebase-admin");
require('dotenv').config()
// const serviceAccount = require("./take-your-car-firebase-adminsdk-fbsvc-d051b7c613.json");
const app = express()
const port = process.env.PORT || 3000

app.use(cors());
app.use(express.json());


const uri = `mongodb+srv://${process.env.MONGODB_USER}:${process.env.MONGODB_PASS}@cluster0.pbxyyqj.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});




admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
});




// admin.initializeApp({
//     credential: admin.credential.cert(serviceAccount)
// });








const verifyFireBaseToken = async (req, res, next) => {
    const authHeader = req.headers?.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({ message: 'Unauthorized Access' })
    }
    const Token = authHeader.split(" ")[1];

    try {
        const decoded = await admin.auth().verifyIdToken(Token);

        req.decoded = decoded;

        next();
    }
    catch (error) {
        return res.status(401).send({ message: 'Unauthorized Access' })
    }


}







async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();

        const usersCollection = client.db("take_your_car").collection("users");
        const carsCollection = client.db("take_your_car").collection("cars");
        const bookingCollection = client.db("take_your_car").collection("booking");


        // User 
        app.get('/', (req, res) => {
            res.send('Hello World With car-rental-service')
        })


        app.post('/addUser', async (req, res) => {
            const result = await usersCollection.insertOne(req.body);
            res.send(result)
        })










        // Booking

        app.get('/mybooked', verifyFireBaseToken, async (req, res) => {
            const email = req.query.email;



            if (email !== req.decoded.email) {
                return res.status(403).message({ message: 'Forbidden access' })
            }



            const quary = { bookedBy: email };
            const result = await bookingCollection.find(quary).toArray();
            const carPromises = result.map(async (x) => {
                const car = await carsCollection.findOne({ _id: new ObjectId(String(x.carId)) });
                const bookingId = x._id
                const fullCarInfo = { ...x, ...car, bookingId }
                return fullCarInfo;
            });
            const cars = await Promise.all(carPromises);
            res.send(cars)
        })


        app.post('/booking', async (req, res) => {
            const result = await bookingCollection.insertOne(req.body);
            res.send(result)
        })

        app.delete('/booked/delete/:id', async (req, res) => {
            const id = req.params.id;
            const quary = { _id: new ObjectId(id) };
            const result = await bookingCollection.deleteOne(quary);
            res.send(result);
        })









        // Cars Operations
        app.get("/cars", async (req, res) => {
            const result = await carsCollection.find().toArray();
            res.send(result)
        })



        app.get('/cars/available', async (req, res) => {
            const result = await carsCollection.find({ availability: "Available" }).toArray();
            res.send(result)
        })

        app.get('/car/:id', async (req, res) => {
            const id = req.params.id;
            const quary = { _id: new ObjectId(id) }
            const result = await carsCollection.findOne(quary)
            res.send(result)
        })

        app.get('/myCars', verifyFireBaseToken, async (req, res) => {
            const email = req.query.email;

            if (email !== req.decoded.email) {
                return res.status(403).send({ message: 'Forbidden access' })
            }

            const quary = { email: email };
            const result = await carsCollection.find(quary).toArray();
            res.send(result)
        })

        app.post("/addCar", async (req, res) => {
            const result = await carsCollection.insertOne(req.body);
            res.send(result)
        })

        app.patch('/car/:id', async (req, res) => {
            const id = req.params.id;
            const quary = { _id: new ObjectId(id) }
            const updateInfo = {
                $set: req.body
            };
            const options = {};
            const result = await carsCollection.updateOne(quary, updateInfo, options);
            res.send(result)
        })

        app.delete('/car/delete/:id', async (req, res) => {
            const id = req.params.id;
            const quary = { _id: new ObjectId(id) }
            const result = carsCollection.deleteOne(quary);
            res.send(result)
        })







        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        // console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);



app.listen(port, () => {
    console.log(`This server is running on ${port}`)
})