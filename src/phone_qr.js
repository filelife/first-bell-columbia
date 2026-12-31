// macOS JavaScript for Automation. Render a local QR code using Core Image.
ObjC.import('CoreImage')
ObjC.import('AppKit')
function run(argv) {
 const filter=$.CIFilter.filterWithName("CIQRCodeGenerator")
 filter.setValueForKey($(argv[0]).dataUsingEncoding($.NSUTF8StringEncoding),"inputMessage")
 filter.setValueForKey($("M"),"inputCorrectionLevel")
 const rep=$.NSBitmapImageRep.alloc.initWithCIImage(filter.outputImage)
 const png=rep.representationUsingTypeProperties($.NSPNGFileType,$.NSDictionary.dictionary)
 return ObjC.unwrap(png.base64EncodedStringWithOptions(0))
}
