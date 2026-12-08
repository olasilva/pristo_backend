import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import {createClient} from '@supabase/supabase-js'

const {SUPABASE_URL,SUPABASE_SERVICE_KEY,ADMIN_KEY,CORS_ORIGIN,PORT=5000}=process.env
const missingConfig=['SUPABASE_URL','SUPABASE_SERVICE_KEY','ADMIN_KEY'].filter(key=>{
  const value=process.env[key]
  return !value||/YOUR-PROJECT|PASTE_YOUR_|REPLACE_WITH_/i.test(value)
})
if(missingConfig.length){
  console.error(`Set valid ${missingConfig.join(', ')} in .env (copy values from your Supabase project)`)
  process.exit(1)
}
try{
  const url=new URL(SUPABASE_URL)
  if(!['http:','https:'].includes(url.protocol))throw new Error()
}catch{
  console.error('SUPABASE_URL must be a valid http:// or https:// URL')
  process.exit(1)
}
const db=createClient(SUPABASE_URL,SUPABASE_SERVICE_KEY,{auth:{persistSession:false}})
const app=express()
app.set('trust proxy',1)
const allowedOrigins=CORS_ORIGIN?.split(',').map(origin=>origin.trim()).filter(Boolean)
app.use(helmet(),cors({origin:allowedOrigins?.length?allowedOrigins:true}),express.json({limit:'100kb'}))
app.use('/api',rateLimit({windowMs:15*60*1000,limit:300}))

const admin=(req,res,next)=>req.get('x-admin-key')===ADMIN_KEY?next():res.status(401).json({error:'Wrong admin key'})
const fail=(res,e)=>{console.error(e);res.status(500).json({error:'Server error'})}
const CATS=['land','house','vehicle']

app.get('/api/health',(_,res)=>res.json({ok:true}))

app.get('/api/listings',async(req,res)=>{
  const {category,q,maxPrice}=req.query
  let s=db.from('listings').select('*').eq('published',true).order('featured',{ascending:false}).order('created_at',{ascending:false})
  if(CATS.includes(category))s=s.eq('category',category)
  if(maxPrice&&!isNaN(maxPrice))s=s.lte('price',Number(maxPrice))
  if(q){const t=String(q).replace(/[^\w\s-]/g,'').slice(0,60);s=s.or(`location.ilike.%${t}%,title.ilike.%${t}%`)}
  const {data,error}=await s;error?fail(res,error):res.json(data)
})
app.get('/api/listings/:id',async(req,res)=>{
  const {data,error}=await db.from('listings').select('*').eq('id',req.params.id).eq('published',true).single()
  error?res.status(404).json({error:'Not found'}):res.json(data)
})
app.post('/api/inquiries',rateLimit({windowMs:60*60*1000,limit:10}),async(req,res)=>{
  const {name,phone,email,message,listing_id}=req.body||{}
  if(!name?.trim()||!phone?.trim()||!message?.trim())return res.status(400).json({error:'Name, phone and message are required'})
  const {error}=await db.from('inquiries').insert({name:name.slice(0,120),phone:phone.slice(0,40),email:email?.slice(0,160)||null,message:message.slice(0,2000),listing_id:listing_id||null})
  error?fail(res,error):res.status(201).json({ok:true})
})

app.post('/api/admin/listings',admin,async(req,res)=>{
  const b=req.body||{}
  if(!b.title||!CATS.includes(b.category)||!b.location||!(b.price>=0))return res.status(400).json({error:'Title, category, location and price are required'})
  const {data,error}=await db.from('listings').insert({title:b.title,category:b.category,location:b.location,price:b.price,specs:b.specs||'',description:b.description||'',image_url:b.image_url||'',featured:!!b.featured}).select().single()
  error?fail(res,error):res.status(201).json(data)
})
app.put('/api/admin/listings/:id',admin,async(req,res)=>{
  const {id,created_at,...b}=req.body||{}
  const {data,error}=await db.from('listings').update(b).eq('id',req.params.id).select().single()
  error?fail(res,error):res.json(data)
})
app.delete('/api/admin/listings/:id',admin,async(req,res)=>{
  const {error}=await db.from('listings').delete().eq('id',req.params.id);error?fail(res,error):res.json({ok:true})
})
app.get('/api/admin/inquiries',admin,async(_,res)=>{
  const {data,error}=await db.from('inquiries').select('*').order('created_at',{ascending:false}).limit(200);error?fail(res,error):res.json(data)
})
app.listen(PORT,()=>console.log(`Pristo API running on :${PORT}`))
