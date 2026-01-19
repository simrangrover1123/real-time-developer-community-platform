const express = require("express");
const app = express();
const user = require('./modules/user');
const path = require('path');
const mongoose = require("mongoose");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require("cookie-parser");
const upload = require('./configs/multerconfig');

//setup view eingine as ejs
app.set('view engine', 'ejs');
//parser so that i can access data using forms
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
//static file set as public so that it will find all the static files in public
app.use(express.static(path.join(__dirname, "public")));
//cookie parser so that i can set and retirve cookie
app.use(cookieParser());

// Middleware: Check if logged in
function isloggedin(req, res, next) {
    if (!req.cookies.token) {
        return res.redirect('/login');
    }
    try {
        let data = jwt.verify(req.cookies.token, "shhhhhhh");
        req.user = data;
        next();
    } catch (err) {
        return res.redirect('/');
    }
}

// Routes the home page consisting of if you dont have account sign up otherwise login
app.get('/', (req, res) => {
    res.render("index");
});
//profile route so that when ever i want to eneter anywere i can enter using profile route
app.get('/profile',isloggedin,async(req,res)=>{
    const token = req.cookies.token; // read from cookies
    if (!token) return res.status(401).send('No token found');
    try {
        const decoded = jwt.verify(token, 'shhhhhhh'); // same secret used to sign
        const email = decoded.email; // email from payload
        let person4= await user.findOne({Email:email});
        res.render("profile", {user1:person4});
      } 
      catch (err) {
        res.status(403).send('Invalid token');
      }
})
//post route so that when i take photos from profile page i can upload it to desire location
app.post('/upload', isloggedin, upload.single('filename'), async (req, res) => {
    let caption = req.body.caption;
    let img = req.file.filename;
    let path=`/images/uploads/${img}`;
    let user30=await user.findOneAndUpdate(
        { Email: req.user.email },
        { $push: { post: { image: path, caption: caption } } }
    );
    res.redirect('/profile');
});
//when i want to login go in this route
app.get('/login', (req, res) => {
    res.render("loginpage");
});
//when i want to signin go in this route
app.get('/signin', (req, res) => {
    res.render("signin");
});
//post route for login
app.post('/login', async (req, res) => {
    let email = req.body.email;
    let password = req.body.password;

    const person = await user.findOne({ Email:email });
    if (!person) return res.status(400).send("User not found");

    const comp = await bcrypt.compare(password, person.password);
    if (!comp) return res.status(400).send("Invalid password");

    let token = jwt.sign({ email:email }, 'shhhhhhh');
    res.cookie("token", token);
    res.render("profile", { user1: person });
});
//signin route
app.post('/signin', async (req, res) => {
    let { username, email, password, age } = req.body;
    let dupli=await user.findOne({username:username})
    if(dupli){
        return res.status(400).send("userwith same name is already there");
    }
    if(age<18){
        return res.status(400).send("age less than 18 not allowed(agr choti bhi hai to juth dal de)");
    }
    bcrypt.genSalt(10, (err, salt) => {
        bcrypt.hash(password, salt, async (err, hash) => {
            let person = await user.create({
                username,
                Email:email,
                password: hash,
                age,
                posts: []
            });
            let token = jwt.sign({ email:email }, 'shhhhhhh');
            res.cookie("token", token);
            res.render('profile',{user1:person});
        });
    });
});

app.get('/logout', (req, res) => {
    res.cookie("token", "");
    res.redirect('/');
});

//made the route dynamic so that i can acces the username and send it while rendering 
app.get('/chatroom/:username',isloggedin,(req,res)=>{
    console.log(req.cookies.token);
    res.render('chat',{username:req.params.username});
});
//route when some one visit someone else profile and its not the owner of the account
app.get('/nonuserprofile/:username',isloggedin,async (req,res)=>{
    let someone=await user.findOne({username:req.params.username});
    res.render('nonuserprofile',{user1:someone});
})
//route to change the profile pic and made the route dynamic so that i can access username latter
app.get('/changeprofilepic/:username',isloggedin,(req,res)=>{
    res.render('changeprofile',{username:req.params.username})
})
//with help of multer i have uploaded the file
app.post('/changeprofilepic/:username',isloggedin,upload.single('profile'),async(req,res)=>{
    let img = req.file.filename;  
    let path=`/images/uploads/${img}`;
    const update=await user.findOneAndUpdate(
        {username:req.params.username},
        {profilePic:path},
        {new:true}
    );  
    res.redirect('/profile');
})
//comment route 
app.post('/comments/:username',isloggedin,async(req,res)=>{
    let ele=await user.findOneAndUpdate(
        {username:req.params.username , "post._id": req.body.postid},
        { $push: { "post.$.comments": req.body.comments } }
    )
    //it will redirect to the page the request came from
    res.redirect('/profile'); 
})
app.post('/comments1/:username',isloggedin,async(req,res)=>{
    let ele=await user.findOneAndUpdate(
        {username:req.params.username , "post._id": req.body.postid},
        //push is to push element in array
        { $push: { "post.$.comments": req.body.comments } }
    )
    // used to redirect to the same page that has sent the request
    res.redirect(req.get('referer')); 
})
app.get('/delete/:username/:postid',isloggedin,async(req,res)=>{
    let ele=await user.findOneAndUpdate(
        {username:req.params.username},
        //pull is to delete element from the array 
        { $pull: { post: { _id: req.params.postid } } }
    )
    res.redirect('/profile');
})
module.exports=app;
