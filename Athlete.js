const mongoose = require('mongoose');

const athleteSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true, // το βαζεις όταν θες να υπαρχει υποχρεωτικά
  },
  score:{
    type: Number,
    required:true
  } 
});

const Athlete = mongoose.model('Athlete', athleteSchema);

module.exports = Athlete;