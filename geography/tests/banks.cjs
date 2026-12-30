const {course}=require('../catalog')
const {createAssessment}=require('../assessment/core')
module.exports=createAssessment(course,['7a','7b','8a','8b'].map(k=>require('../assessment/'+k)))
