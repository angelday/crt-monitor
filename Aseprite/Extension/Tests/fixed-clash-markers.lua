local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a'); file:close()
local implementation = assert(source:match('(local function clashMarkerPixel.-)\nlocal function refreshPreviewInfo'))
local marker = assert(source:match('(local clashMarkerColor = [^\n]+)'))
local env = setmetatable({ColorMode={RGB=1,INDEXED=2,GRAY=3}, extensionPropertyKey='test', clashLayerStructureAllowed=true}, {__index=_G})
env.ImageSpec = function(value) return value end
env.Point = function(x,y) return {x=x,y=y} end
local imageId=0
local function makeImage(spec)
  imageId=imageId+1
  local image={id=imageId,width=spec.width,height=spec.height,colorMode=spec.colorMode,spec=spec,values={}}
  for n=1,spec.width*spec.height do image.values[n]=spec.transparentColor or 0 end
  function image:clear() for n=1,#self.values do self.values[n]=self.spec.transparentColor or 0 end end
  function image:drawPixel(x,y,value) self.values[y*self.width+x+1]=value end
  function image:pixels()
    local n=0
    return function()
      n=n+1; if n>#self.values then return nil end
      return setmetatable({x=(n-1)%self.width,y=math.floor((n-1)/self.width)},
        {__call=function(_,value) if value then self.values[n]=value end; return self.values[n] end})
    end
  end
  function image:isEqual(other)
    if self.colorMode~=other.colorMode or self.width~=other.width or self.height~=other.height then return false end
    for n,value in ipairs(self.values) do if value~=other.values[n] then return false end end
    return true
  end
  return setmetatable(image,{
    __index=function(self,key) if key=='bytes' then return table.concat(self.values,',') end end,
    __newindex=function(self,key,value)
      if key=='bytes' then
        local values={}; for item in value:gmatch('[^,]+') do values[#values+1]=tonumber(item) end
        self.values=values
      else rawset(self,key,value) end
    end
  })
end
env.Image=function(value)
  if value.values then
    local image=makeImage(value.spec); for n,pixel in ipairs(value.values) do image.values[n]=pixel end
    return image
  end
  return makeImage(value)
end
local nextId=10
local function newLayer(reference)
  nextId=nextId+1
  local properties={}
  local layer={id=nextId,name='Color clashes',isImage=true,isReference=reference,isVisible=false,isEditable=false,opacity=128,cels={}}
  layer.properties=function(_,value) if value then properties=value end; return properties end
  layer.cel=function(_,frame) for _,cel in ipairs(layer.cels) do if cel.frame.frameNumber==frame then return cel end end end
  return layer
end
local old=newLayer(false)
old.properties('test',{colorClashes=true,tintOnly=true,tintVersion=2})
old.name='My renamed clash marks'; old.isVisible=true
old.blendMode=3; old.color={r=1,g=2,b=3}; old.data='saved layer note'
local sprite={width=8,height=8,colorMode=2,transparentColor=16,layers={old},frames={{frameNumber=1},{frameNumber=2}},palettes=setmetatable({},{__index=function() error('Markers must never use the calibrated palette') end})}
old.parent=sprite; old.stackIndex=1
function sprite:newCel(layer,frame,image,position)
  local cel={image=env.Image(image),position=position,frame={frameNumber=frame},opacity=255,zIndex=0,
    bounds={x=position.x,y=position.y,width=image.width,height=image.height}}
  for n,other in ipairs(layer.cels) do if other.frame.frameNumber==frame then table.remove(layer.cels,n); break end end
  layer.cels[#layer.cels+1]=cel
  return cel
end
function sprite:deleteLayer(layer) for n,item in ipairs(self.layers) do if item==layer then table.remove(self.layers,n); break end end end
for frame=1,2 do
  local image=makeImage{width=8,height=8,colorMode=2,transparentColor=16}
  image:drawPixel(frame,frame,4)
  sprite:newCel(old,frame,image,{x=0,y=0})
end
local originalPalette=sprite.palettes
env.managedPaletteSprite=sprite
local originalSprite,originalLayer,originalFrame={},{},{}
env.app={sprite=originalSprite,layer=originalLayer,frame=originalFrame,refresh=function() end,
  transaction=function(_,action) action() end,
  pixelColor={rgba=function(r,g,b,a) return (a<<24)|(b<<16)|(g<<8)|r end,rgbaA=function(value) return (value>>24)&255 end},
  command={NewLayer=function(parameters)
    assert(parameters.reference and parameters.top and not parameters.ask)
    local layer=newLayer(true); layer.name=parameters.name; layer.parent=sprite; layer.stackIndex=1
    -- Native reference-layer creation initially places the layer below artwork.
    table.insert(sprite.layers,1,layer)
  end}}
env.findClashLayer=function(layers)
  for _,layer in ipairs(layers) do if layer.properties('test').colorClashes then return layer end end
end
local mask, update=assert(load(marker..'\n'..implementation..'\nreturn clashLayerImage, updateClashLayer','fixed clash markers','t',env))()
local analysis={width=8,height=8,clashes={{x=0,y=0,width=4,height=8}}}
local rgba=env.app.pixelColor.rgba(176,0,255,255)
local first=mask(sprite,analysis)
assert(first.colorMode==2 and first.values[1]==4 and first.values[8]==16)
update(sprite,1,analysis)
local layer=sprite.layers[1]
assert(layer~=old and layer.isReference and layer.isVisible and layer.opacity==170)
assert(layer.name==old.name and layer.properties('test').tintVersion==3 and #layer.cels==2)
assert(layer.blendMode==old.blendMode and layer.color==old.color and layer.data==old.data)
assert(layer:cel(2).image.values[2*8+2+1]==4)
assert(layer:cel(2).image.values[1]==16)
assert(env.app.sprite==originalSprite and env.app.layer==originalLayer and env.app.frame==originalFrame)
assert(sprite.palettes==originalPalette)
-- Calibration inputs and palette changes cannot alter the annotation raster.
env.viceSettings={brightness=0,contrast=0,saturation=200,tint=25,gamma=4,model='6569R1'}
assert(first:isEqual(mask(sprite,analysis)))
layer.opacity=73
update(sprite,1,analysis)
assert(sprite.layers[1]==layer and layer.opacity==73)
-- A custom opacity is retained during a legacy layer upgrade, too.
local custom=newLayer(false);custom.parent=sprite;custom.stackIndex=1;custom.opacity=73
custom.properties('test',{colorClashes=true,tintOnly=true,tintVersion=2})
for _,cel in ipairs(layer.cels) do custom.cels[#custom.cels+1]=cel end
sprite.layers={custom}
update(sprite,1,analysis)
assert(sprite.layers[1].opacity==73)
-- Custom opacity also survives upgrades from the original border/stipple style.
custom.properties('test',{colorClashes=true})
sprite.layers={custom}
update(sprite,1,analysis)
assert(sprite.layers[1].opacity==73)
-- Undo/redo may clear a stale legacy mask but must not replace its layer.
sprite.layers={custom}
env.clashLayerStructureAllowed=false
update(sprite,1,analysis)
assert(sprite.layers[1]==custom and not custom.isReference)
env.clashLayerStructureAllowed=true
-- Fresh annotations sit above artwork, despite native reference-layer placement.
local artwork=newLayer(false); artwork.name='Artwork'
sprite.layers={artwork}
update(sprite,1,analysis)
local created=env.findClashLayer(sprite.layers)
assert(created.isReference and created.parent==sprite and created.stackIndex==#sprite.layers)
assert(created.isVisible and not created.isEditable and created.opacity==170)
created.isVisible=false
update(sprite,1,analysis)
assert(not created.isVisible, 'Refreshing must preserve a manual eye change')
assert(#created.cels==2 and created:cel(1).image.colorMode==2)
assert(env.app.sprite==originalSprite and env.app.layer==originalLayer and env.app.frame==originalFrame)
-- An old RGBA reference in Indexed mode must never be treated as a row
-- of indices. Check the first and last cells and the transparent gap.
local legacy=newLayer(true)
legacy.properties('test',{colorClashes=true,tintOnly=true,tintVersion=3})
legacy.isVisible=true; legacy.parent=sprite; legacy.stackIndex=1; legacy.opacity=99
sprite.layers={legacy}
for frame=1,2 do
  local image=makeImage{width=8,height=8,colorMode=1}
  image:drawPixel(7,7,rgba)
  sprite:newCel(legacy,frame,image,{x=0,y=0})
end
update(sprite,1,analysis)
local migrated=sprite.layers[1]
assert(migrated~=legacy and migrated.opacity==99 and migrated.isVisible)
assert(migrated:cel(1).image.values[1]==4 and migrated:cel(1).image.values[8]==16)
assert(migrated:cel(2).image.values[1]==16 and migrated:cel(2).image.values[64]==4)
update(sprite,1,nil)
for _,value in ipairs(migrated:cel(1).image.values) do assert(value==16) end

-- Own-palette documents use the closest visible entry of the frame,
-- leaving both transparent slots and the artwork palette alone.
local function palette(frame, colors)
  colors.frameNumber=frame
  function colors:getColor(i) return self[i+1] end
  return colors
end
local purple={red=176,green=0,blue=255,alpha=255}
local clear={red=176,green=0,blue=255,alpha=0}
local white={red=255,green=255,blue=255,alpha=255}
-- Aseprite's palette list raises "index out of bounds" past its end instead
-- of returning nil, as ipairs needs, so the stand-in does too.
local function paletteList(...)
  local items={...}
  return setmetatable({},{__len=function() return #items end,__index=function(_,i)
    if items[i]==nil then error('index out of bounds '..tostring(i)) end
    return items[i]
  end})
end
env.managedPaletteSprite=nil
sprite.transparentColor=0
sprite.palettes=paletteList(palette(1,{purple,white,clear,purple}),palette(2,{purple,purple,clear,white}))
assert(mask(sprite,analysis,1).values[1]==3 and mask(sprite,analysis,1).values[8]==0)
assert(mask(sprite,analysis,2).values[1]==1 and #sprite.palettes[2]==4)
-- A document with one palette, as New C64 Document makes.
sprite.palettes=paletteList(palette(1,{white,purple,clear,white}))
assert(mask(sprite,analysis,1).values[1]==1 and mask(sprite,analysis,2).values[1]==1)
sprite.palettes=paletteList(palette(1,{purple,white,clear,purple}),palette(2,{purple,purple,clear,white}))
sprite.colorMode=1
local rgb=mask(sprite,analysis,1)
assert(rgb.colorMode==1 and rgb.values[1]==rgba and rgb.values[8]==0)
sprite.colorMode=3
env.app.pixelColor.graya=function(v,a) return v | (a << 8) end
local gray=mask(sprite,analysis,1)
assert(gray.colorMode==3 and gray.values[1]==65535 and gray.values[8]==0)
print('Clash markers passed: native color modes, transparency, frame palettes, migration, opacity and undo.')
