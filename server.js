const http=require('http');
const {Server}=require('socket.io')
const app=require('./app');
const message = require('./modules/message');
const rooms = require('./modules/rooms');


const server = http.createServer(app);
const io= new Server(server);

//when user gets connected this code will get run
io.on('connection', (socket) => {
    //socket.on is to catch the event coming from the other side 

    //event name join room is catched and room is used as the parameter
    let roomdoc;
    socket.on('join_room', async (room) => {
        //stored the user in a temporary room and then send to ui using this then sore the data in ui after that join the user to real room
        socket.join('temproom');
        roomdoc=await rooms.findOne({name:room});
        if(!roomdoc){
            roomdoc=await rooms.create({
                name:room,
                messages:[]
            })
            console.log("new room is created")
        }
        else{
            console.log("found old room")
            let arr=roomdoc.messages;
            arr.forEach(element => {
                console.log("getting old messages")
                io.to('temproom').emit('receive_message', {
                    text:  element.text,
                    sender:  element.sender
                    // createdAt: newMsg.createdAt
                });
            });
        }
        //leave the temporary room and join the room
        socket.leave('temproom');
        socket.join(room);
    });

    //if event leave is called we will leave the joined room 
    socket.on('leave',(room)=>{
        socket.leave(room);
    })

    //meassage is emit to all of the user 
    socket.on('send_message', async (data) => {
        // Send to everyone in the room
        let newmeassage= await message.create({
            sender: data.username,
            text: data.text
        })
        let newm=await rooms.findOneAndUpdate(
            {name:data.room},
            { $push: { messages: { sender: newmeassage.sender, text:  newmeassage.text } } },
            { new: true }
        )
        console.log(newm);
        io.to(data.room).emit('receive_message', {

            text:  newmeassage.text,
            sender:  newmeassage.sender
            // createdAt: newMsg.createdAt
        });
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});