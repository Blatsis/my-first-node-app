const mongoose = require('mongoose');

const athleteSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true 
  },
  discipline:{
    type: String,
    required:true
  } ,
  mark:{
    type: Number,
    required:true
  },
  competition:{
    type: String,
    required:true
  },
  date:{
    type: String,
    required:true
  },
  dateBirth:{
    type: String,
    required:true
  },
  wind:{
    type: Number
  }
});

const Athlete = mongoose.model('Athlete', athleteSchema);

module.exports = Athlete;