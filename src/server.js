import dotenv from "dotenv"
dotenv.config( {
    path: "./.env"
})
import { app } from "./app.js"
import connectDB from "./db/index.js"


const PORT = process.env.PORT 


connectDB()
.then( () => {
 app.listen(PORT, () => {
    console.log(`app is listening on ${PORT}`)
})
})

.catch( (err) => {
    console.log(`mongodb connection error`, err)
})