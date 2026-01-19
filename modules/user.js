require("dotenv").config();
const mongoose=require('mongoose');
mongoose.connect(process.env.MONGODB_URI);

const userSchema=mongoose.Schema({
    username:String,
    Email:String,
    password:String,
    age:Number,
    profilePic: {
        type: String,
        default: "/images/uploads/default.jpg", 
    },        
    post:[
        {
            image: String,   
            caption: String,
            comments:[{
                type:String
                }
            ],
            likes:Number
        }
    ],
});

module.exports=mongoose.model("user",userSchema);